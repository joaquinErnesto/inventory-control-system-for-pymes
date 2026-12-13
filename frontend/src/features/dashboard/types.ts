import type {
  PaymentMethodValue,
  PaymentStatusValue,
  TransactionTypeValue,
  UnitOfMeasureValue,
} from '../../shared/constants/enums'

export type LowStockItemDto = {
  product_id: number
  product_name: string
  current_stock: number
  min_threshold: number
  status: string
}

export type ExpiringBatchDto = {
  product_name: string
  batch_number: string | null
  current_quantity: number
  expiration_date: string
  days_remaining: number
}

export type SaleSummaryDto = {
  id: number
  customer_id: number | null
  payment_method: PaymentMethodValue
  payment_status: PaymentStatusValue
  total_amount: string
  sold_at: string
}

export type InventoryTransactionDto = {
  id: number
  product_id: number
  batch_id: number
  user_id: number
  quantity_changed: number
  transaction_type: TransactionTypeValue
  sale_id: number | null
  loss_id: number | null
  notes: string | null
  performed_at: string
}

export type SalesPerformanceDto = {
  start_date: string
  end_date: string
  customer_id: number | null
  total_sales_count: number
  total_revenue: string
  average_sale: string
  sales_records: SaleSummaryDto[]
}

export type InventoryTransactionSummaryDto = {
  total_transactions: number
  incoming_transactions: number
  outgoing_transactions: number
  loss_transactions: number
  adjustment_transactions: number
}

export type ProductSummaryDto = {
  id: number
  category_id: number
  name: string
  description: string | null
  sku_or_barcode: string | null
  unit_of_measure: UnitOfMeasureValue
  base_price: string
  min_stock_threshold: number
  is_active: boolean
  created_at: string
}

export type DashboardKpi = {
  revenue: string
  salesCount: number
  averageSale: string
}

export type LowStockRow = {
  productId: number
  productName: string
  currentStock: number
  minThreshold: number
  shortage: string
  statusLabel: string
}

export type ExpiringBatchRow = {
  productName: string
  batchNumber: string | null
  quantity: number
  expirationDate: string
  daysRemaining: number
}

export type RecentSaleRow = {
  id: number
  soldAt: string
  total: string
  paymentMethod: string
  paymentStatus: string
  customerLabel: string
}

export type ActivityRow = {
  id: number
  typeLabel: string
  productLabel: string
  quantityChanged: number
  performedAt: string
}

export type TransactionSummary = {
  total: number
  incoming: number
  outgoing: number
  losses: number
  adjustments: number
}

export type CatalogProductRow = {
  id: number
  name: string
  unitLabel: string
  price: string
}
