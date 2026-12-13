import type {
  PaymentMethodValue,
  PaymentStatusValue,
} from '../../shared/constants/enums'

/**
 * `FR-REP-02`: `GET /reports/low-stock` returns one row per active product at
 * or below its minimum. It carries no category or last-entry field (B7).
 */
export type LowStockItemDto = {
  product_id: number
  product_name: string
  current_stock: number
  min_threshold: number
  status: 'REORDER_NOW' | 'AT_THRESHOLD'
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
}

/**
 * `FR-REP-03` + B4: the expiring report has no `batch_id`, supplier or prices,
 * so there is no navigation and no loss action from these rows.
 */
export type ExpiringBatchDto = {
  product_name: string
  batch_number: string | null
  current_quantity: number
  expiration_date: string
  days_remaining: number
}

export type ExpiringRow = {
  id: string
  productName: string
  batchLabel: string
  quantity: number
  quantityLabel: string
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
