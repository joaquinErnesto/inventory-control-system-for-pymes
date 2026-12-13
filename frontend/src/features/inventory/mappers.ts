import Decimal from 'decimal.js'
import {
  TRANSACTION_TYPE_LABELS,
  type TransactionTypeValue,
} from '../../shared/constants/enums'
import { formatSignedCount } from '../../shared/lib/counts'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse } from '../../shared/types/api'
import type {
  BatchAuditDto,
  BatchAuditRow,
  CatalogItemDto,
  InventoryBatchDetail,
  InventoryBatchDto,
  InventoryBatchPayload,
  InventoryBatchRow,
  ReceiveBatchFormValues,
  ReceiveSummary,
} from './types'
import {
  INTEGER_INPUT_PATTERN,
  PRICE_INPUT_PATTERN,
} from './validators/receiveBatchSchema'

const percentFormatter = new Intl.NumberFormat('es', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

function parsePositiveDecimal(value: string): Decimal | null {
  const normalized = value.trim().replace(',', '.')

  if (!PRICE_INPUT_PATTERN.test(normalized)) {
    return null
  }

  try {
    const amount = new Decimal(normalized)

    return amount.gt(0) ? amount : null
  } catch {
    return null
  }
}

function parsePositiveInteger(value: string): number | null {
  const normalized = value.trim()

  if (!INTEGER_INPUT_PATTERN.test(normalized)) {
    return null
  }

  const quantity = Number.parseInt(normalized, 10)

  return quantity > 0 ? quantity : null
}

function optionalText(value: string | null): string | null {
  return value?.trim() || null
}

function mapBatchFacts(batch: InventoryBatchDto) {
  return {
    id: batch.id,
    batchNumber: optionalText(batch.batch_number),
    receivedAt: formatDateTime(batch.received_date),
    expiresAt: batch.expiration_date
      ? formatDate(batch.expiration_date)
      : null,
    initialQuantity: batch.initial_quantity,
    currentQuantity: batch.current_quantity,
    costPrice: formatMoney(batch.cost_price),
    sellingPrice: formatMoney(batch.selling_price),
  }
}

export function mapCatalogNames(
  response: ApiListResponse<CatalogItemDto>,
): Map<number, string> {
  return new Map(response.data.map((item) => [item.id, item.name]))
}

export function mapBatches(
  response: ApiListResponse<InventoryBatchDto>,
  productNames: ReadonlyMap<number, string> = new Map(),
  supplierNames: ReadonlyMap<number, string> = new Map(),
): PageModel<InventoryBatchRow> {
  return mapPage(response, (batch) => ({
    ...mapBatchFacts(batch),
    // B3: `GET /batches` only returns IDs. Resolve with the catalog or show —.
    productName: productNames.get(batch.product_id) ?? null,
    supplierName:
      batch.supplier_id === null
        ? null
        : supplierNames.get(batch.supplier_id) ?? null,
  }))
}

/**
 * FR-INV-05: batch detail is the destination of a successful reception.
 * FR-INV-06 adds product, supplier and audit to this same screen.
 */
export function mapBatchDetail(
  batch: InventoryBatchDto,
): InventoryBatchDetail {
  return {
    ...mapBatchFacts(batch),
    notes: optionalText(batch.notes),
  }
}

function transactionTypeLabel(value: string): string {
  return Object.hasOwn(TRANSACTION_TYPE_LABELS, value)
    ? TRANSACTION_TYPE_LABELS[value as TransactionTypeValue]
    : value
}

/**
 * FR-INV-06 / FR-INV-07: renders the audit trail returned by the admin-only
 * `GET /reports/batch-audit/{id}`. The backend already logs the reception as
 * an `IN` movement equal to `initial_quantity`, so that opening row starts at
 * the initial quantity instead of adding it twice. The running balance is the
 * only derived value and is computed with `decimal.js` in ascending order.
 */
export function mapBatchAudit(audit: BatchAuditDto): BatchAuditRow[] {
  const ascending = [...audit.audit_trail].sort((left, right) =>
    left.performed_at.localeCompare(right.performed_at),
  )
  let balance = new Decimal(audit.initial_quantity)
  let openingApplied = false

  return ascending.map((transaction, index) => {
    const isOpening =
      !openingApplied &&
      transaction.type === 'IN' &&
      transaction.quantity_change === audit.initial_quantity

    if (isOpening) {
      openingApplied = true
    } else {
      balance = balance.plus(transaction.quantity_change)
    }

    return {
      id: `${transaction.performed_at}-${index}`,
      performedAt: formatDateTime(transaction.performed_at),
      typeLabel: transactionTypeLabel(transaction.type),
      quantity: transaction.quantity_change,
      quantityLabel: formatSignedCount(transaction.quantity_change),
      balanceLabel: balance.toFixed(0),
      notes: optionalText(transaction.notes),
    }
  })
}

export function mapBatchFormToPayload(
  values: ReceiveBatchFormValues,
): InventoryBatchPayload {
  return {
    product_id: Number.parseInt(values.product_id, 10),
    supplier_id: values.supplier_id
      ? Number.parseInt(values.supplier_id, 10)
      : null,
    batch_number: values.batch_number.trim() || null,
    initial_quantity: Number.parseInt(values.initial_quantity, 10),
    cost_price: values.cost_price,
    selling_price: values.selling_price,
    expiration_date: values.expiration_date || null,
    notes: values.notes.trim() || null,
  }
}

/**
 * FR-INV-04: the reception summary is derived from the form with decimal.js.
 * Missing or invalid inputs render — so no total, margin or percentage is ever
 * invented while the operator is still typing.
 */
export function mapReceiveSummary(
  values: Pick<
    ReceiveBatchFormValues,
    'initial_quantity' | 'cost_price' | 'selling_price'
  >,
): ReceiveSummary {
  const quantity = parsePositiveInteger(values.initial_quantity)
  const costPrice = parsePositiveDecimal(values.cost_price)
  const sellingPrice = parsePositiveDecimal(values.selling_price)

  const totalInvestment =
    quantity !== null && costPrice !== null
      ? costPrice.mul(quantity)
      : null

  const unitMargin =
    costPrice !== null && sellingPrice !== null
      ? sellingPrice.minus(costPrice)
      : null

  const marginPercent =
    unitMargin !== null && sellingPrice !== null
      ? unitMargin.div(sellingPrice).mul(100).toDecimalPlaces(1)
      : null

  return {
    quantityLabel: quantity !== null ? String(quantity) : '—',
    unitCostLabel: costPrice !== null ? formatMoney(costPrice.toFixed(2)) : '—',
    totalInvestmentLabel:
      totalInvestment !== null ? formatMoney(totalInvestment.toFixed(2)) : '—',
    unitMarginLabel:
      unitMargin !== null ? formatMoney(unitMargin.toFixed(2)) : '—',
    marginPercentLabel:
      marginPercent !== null
        ? `${percentFormatter.format(marginPercent.toNumber())} %`
        : '—',
  }
}
