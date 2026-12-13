import Decimal from 'decimal.js'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  TRANSACTION_TYPE_LABELS,
  UNIT_LABELS,
} from '../../shared/constants/enums'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse, ApiSuccessResponse } from '../../shared/types/api'
import type {
  ActivityRow,
  CatalogProductRow,
  DashboardKpi,
  ExpiringBatchDto,
  ExpiringBatchRow,
  InventoryTransactionDto,
  InventoryTransactionSummaryDto,
  LowStockItemDto,
  LowStockRow,
  ProductSummaryDto,
  RecentSaleRow,
  SaleSummaryDto,
  SalesPerformanceDto,
  TransactionSummary,
} from './types'

const LOW_STOCK_STATUS_LABELS: Record<string, string> = {
  REORDER_NOW: 'Reponer ya',
  AT_THRESHOLD: 'En el mínimo',
}

export function mapSalesKpi(dto: SalesPerformanceDto): DashboardKpi {
  return {
    revenue: formatMoney(dto.total_revenue),
    salesCount: dto.total_sales_count,
    averageSale: formatMoney(dto.average_sale),
  }
}

function shortageLabel(currentStock: number, minThreshold: number): string {
  if (!Number.isFinite(currentStock) || !Number.isFinite(minThreshold)) {
    return '—'
  }

  return new Decimal(minThreshold).minus(currentStock).toString()
}

export function mapLowStock(
  response: ApiSuccessResponse<LowStockItemDto[]>,
): LowStockRow[] {
  return response.data.map((item) => ({
    productId: item.product_id,
    productName: item.product_name,
    currentStock: item.current_stock,
    minThreshold: item.min_threshold,
    shortage: shortageLabel(item.current_stock, item.min_threshold),
    statusLabel: LOW_STOCK_STATUS_LABELS[item.status] ?? '—',
  }))
}

export function mapExpiringSoon(
  response: ApiSuccessResponse<ExpiringBatchDto[]>,
): ExpiringBatchRow[] {
  return response.data.map((batch) => ({
    productName: batch.product_name,
    batchNumber: batch.batch_number,
    quantity: batch.current_quantity,
    expirationDate: formatDate(batch.expiration_date),
    daysRemaining: batch.days_remaining,
  }))
}

export function mapRecentSales(
  response: ApiListResponse<SaleSummaryDto>,
): PageModel<RecentSaleRow> {
  return mapPage(response, (sale) => ({
    id: sale.id,
    soldAt: formatDateTime(sale.sold_at),
    total: formatMoney(sale.total_amount),
    paymentMethod: PAYMENT_METHOD_LABELS[sale.payment_method] ?? '—',
    paymentStatus: PAYMENT_STATUS_LABELS[sale.payment_status] ?? '—',
    customerLabel:
      sale.customer_id === null ? '—' : `Cliente #${sale.customer_id}`,
  }))
}

export function mapTodayActivity(
  response: ApiListResponse<InventoryTransactionDto>,
): PageModel<ActivityRow> {
  return mapPage(response, (transaction) => ({
    id: transaction.id,
    typeLabel: TRANSACTION_TYPE_LABELS[transaction.transaction_type] ?? '—',
    productLabel: `Producto #${transaction.product_id}`,
    quantityChanged: transaction.quantity_changed,
    performedAt: formatDateTime(transaction.performed_at),
  }))
}

export function mapTransactionSummary(
  response: ApiSuccessResponse<InventoryTransactionSummaryDto>,
): TransactionSummary {
  return {
    total: response.data.total_transactions,
    incoming: response.data.incoming_transactions,
    outgoing: response.data.outgoing_transactions,
    losses: response.data.loss_transactions,
    adjustments: response.data.adjustment_transactions,
  }
}

export function mapQuickCatalog(
  response: ApiListResponse<ProductSummaryDto>,
): PageModel<CatalogProductRow> {
  return mapPage(response, (product) => ({
    id: product.id,
    name: product.name,
    unitLabel: UNIT_LABELS[product.unit_of_measure] ?? '—',
    price: formatMoney(product.base_price),
  }))
}
