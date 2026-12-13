import Decimal from 'decimal.js'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  UNIT_LABELS,
  type PaymentMethodValue,
  type PaymentStatusValue,
} from '../../shared/constants/enums'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse } from '../../shared/types/api'
import { CASH_CONSUMER_LABEL } from './constants'
import type {
  PosProductDto,
  PosProductOption,
  SaleCatalogNames,
  SaleHistoryRow,
  SaleListDto,
  SaleReceiptDto,
  SaleReceiptModel,
  SellableBatchDto,
  SellableBatchRow,
} from './types'

/**
 * `FR-SALES-01`: product search results are a projection of the backend
 * response. No price is taken from the product because the POS sells at the
 * batch price (`FR-SALES-02`).
 */
export function mapPosProducts(
  response: ApiListResponse<PosProductDto>,
): PosProductOption[] {
  return response.data.map((product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku_or_barcode?.trim() || null,
    unitLabel: UNIT_LABELS[product.unit_of_measure] ?? '—',
  }))
}

/**
 * `FR-SALES-01`: sellable batches are displayed with their real batch number,
 * expiration date, available quantity and batch selling price. The price stays
 * as the backend decimal string; formatting happens in presentation so
 * `FR-SALES-02` can reuse the exact value.
 */
export function mapSellableBatches(
  response: ApiListResponse<SellableBatchDto>,
): SellableBatchRow[] {
  return response.data.map((batch) => ({
    id: batch.id,
    batchNumber: batch.batch_number?.trim() || null,
    expiresAt: formatDate(batch.expiration_date),
    availableQuantity: batch.current_quantity,
    sellingPrice: batch.selling_price,
  }))
}

export function paymentMethodLabel(value: string): string {
  return Object.hasOwn(PAYMENT_METHOD_LABELS, value)
    ? PAYMENT_METHOD_LABELS[value as PaymentMethodValue]
    : '—'
}

export function paymentStatusLabel(value: string): string {
  return Object.hasOwn(PAYMENT_STATUS_LABELS, value)
    ? PAYMENT_STATUS_LABELS[value as PaymentStatusValue]
    : '—'
}

/**
 * `FR-SALES-08`: B3 is still open on `GET /sales`, so the customer and the
 * cashier are resolved with the catalogs. When a name is not available the ID
 * is shown; no name is ever invented.
 */
export function mapSaleHistory(
  response: ApiListResponse<SaleListDto>,
  names: SaleCatalogNames,
): PageModel<SaleHistoryRow> {
  return mapPage(response, (sale) => ({
    id: sale.id,
    folio: `#${sale.id}`,
    soldAt: formatDateTime(sale.sold_at),
    customer:
      sale.customer_id === null
        ? CASH_CONSUMER_LABEL
        : (names.customerNames.get(sale.customer_id) ??
          `#${sale.customer_id}`),
    cashier: names.userNames.get(sale.user_id) ?? `#${sale.user_id}`,
    paymentMethod: paymentMethodLabel(sale.payment_method),
    paymentStatus: paymentStatusLabel(sale.payment_status),
    total: formatMoney(sale.total_amount),
  }))
}

/**
 * `FR-SALES-06`: the receipt is a faithful projection of `GET /sales/{id}`.
 * The `Subtotal` is the sum of the line subtotals the backend already
 * calculated; the contract has no taxes or discounts, so it must equal
 * `total_amount`. Both values are shown, never recomputed prices.
 */
export function mapSaleReceipt(sale: SaleReceiptDto): SaleReceiptModel {
  const subtotal = sale.items
    .reduce((total, item) => total.plus(new Decimal(item.subtotal)), new Decimal(0))
    .toFixed(2)

  return {
    id: sale.id,
    folio: `#${sale.id}`,
    soldAt: formatDateTime(sale.sold_at),
    customer: sale.customer_name?.trim() || CASH_CONSUMER_LABEL,
    cashier: sale.employee_username,
    paymentMethod: paymentMethodLabel(sale.payment_method),
    paymentStatus: paymentStatusLabel(sale.payment_status),
    lines: sale.items.map((item) => ({
      productId: item.product_id,
      batchId: item.batch_id,
      productName: item.product_name,
      batchLabel: `Lote #${item.batch_id}`,
      quantity: item.quantity_sold,
      unitPrice: formatMoney(item.unit_price),
      subtotal: formatMoney(item.subtotal),
    })),
    subtotal: formatMoney(subtotal),
    total: formatMoney(sale.total_amount),
  }
}
