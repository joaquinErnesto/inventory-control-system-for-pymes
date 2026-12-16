import type {
  PaymentMethodValue,
  PaymentStatusValue,
} from '../../shared/constants/enums'
import type { BatchAuditBalanceRow } from '../../shared/lib/batchAudit'

/**
 * `FR-REP-02`: `GET /reports/low-stock` returns one row per active product at
 * or below its minimum, with its category and most recent batch entry.
 */
export type LowStockItemDto = {
  product_id: number
  product_name: string
  current_stock: number
  min_threshold: number
  status: 'REORDER_NOW' | 'AT_THRESHOLD'
  category_name: string
  last_entry_at: string | null
}

export type LowStockStatus = 'reorder' | 'at_threshold'

export type LowStockRow = {
  productId: number
  productName: string
  currentStock: number
  minThreshold: number
  shortage: string
  status: LowStockStatus
  statusLabel: string
  categoryName: string
  lastEntryLabel: string
}

/**
 * `FR-REP-03` + B4 / D-03: the backend returns the batch and product IDs,
 * supplier and prices, so each row can link to the batch and offer a loss
 * action. Missing supplier/batch still render `—`.
 */
export type ExpiringBatchDto = {
  batch_id: number
  product_id: number
  product_name: string
  batch_number: string | null
  supplier: string | null
  current_quantity: number
  cost_price: string
  selling_price: string
  expiration_date: string
  days_remaining: number
}

export type ExpiringRow = {
  id: string
  batchId: number
  productId: number
  productName: string
  batchLabel: string
  supplierName: string | null
  quantity: number
  quantityLabel: string
  costPriceLabel: string
  sellingPriceLabel: string
  expiresAt: string
  daysRemaining: number
  daysLabel: string
  urgency: 'expired' | 'critical' | 'soon'
}

export type SalesRecordDto = {
  id: number
  customer_id: number | null
  user_id: number
  payment_method: PaymentMethodValue
  payment_status: PaymentStatusValue
  total_amount: string
  sold_at: string
}

/**
 * `FR-REP-04`: the KPIs and the sale records come from the backend; the daily
 * series is the only client-side aggregation and is declared as derived.
 */
export type SalesPerformanceDto = {
  start_date: string
  end_date: string
  customer_id: number | null
  total_sales_count: number
  total_revenue: string
  average_sale: string
  sales_records: SalesRecordDto[]
}

export type DailySalesPoint = {
  date: string
  label: string
  total: string
  value: number
  count: number
}

export type SalesPerformanceRow = {
  id: number
  folio: string
  soldAt: string
  paymentMethod: string
  paymentStatus: string
  total: string
}

export type SalesPerformanceModel = {
  totalSales: number
  totalRevenue: string
  averageSale: string
  daily: DailySalesPoint[]
  records: SalesPerformanceRow[]
}

export type PerformanceRangeValues = {
  start_date: string
  end_date: string
}

/**
 * `FR-REP-07`: the batch audit report needs a batch first. `GET /batches`
 * returns the ID, label, stock, dates and joined product name (B3) needed by
 * the selector.
 */
export type BatchPickerDto = {
  id: number
  batch_number: string | null
  current_quantity: number
  expiration_date: string | null
  received_date: string
}

export type BatchPickerRow = {
  id: number
  batchLabel: string
  currentQuantity: number
  expiresAt: string | null
  receivedAt: string
}

export type BatchAuditTransactionDto = {
  performed_at: string
  type: string
  quantity_change: number
  user_id: number
  sale_id: number | null
  loss_id: number | null
  notes: string | null
}

export type BatchAuditReportDto = {
  batch_id: number
  product_name: string
  batch_number: string | null
  initial_quantity: number
  current_quantity: number
  audit_trail: BatchAuditTransactionDto[]
}

export type BatchAuditRow = BatchAuditBalanceRow
