import type { TransactionTypeValue } from '../../shared/constants/enums'

/**
 * `GET /inventory-transactions` response. B3: the backend joins the product,
 * batch and user display names; missing values are `null` and render `—`.
 */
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
  product_name: string | null
  batch_number: string | null
  username: string | null
}

export type TransactionSummaryDto = {
  total_transactions: number
  incoming_transactions: number
  outgoing_transactions: number
  loss_transactions: number
  adjustment_transactions: number
}

/**
 * Minimal shape used from the catalog endpoints for the `B5` filter options.
 * Extra fields in the real response are ignored.
 */
export type ProductCatalogDto = {
  id: number
  name: string
}

export type BatchCatalogDto = {
  id: number
  batch_number: string | null
}

export type UserCatalogDto = {
  id: number
  username: string
}

export type MovementRow = {
  id: number
  performedAt: string
  transactionType: string
  typeLabel: string
  quantity: number
  quantityLabel: string
  productName: string | null
  batchLabel: string | null
  userName: string | null
  notes: string | null
}

export type CatalogOption = {
  id: string
  label: string
}

export type MovementFilterValues = {
  transactionType: TransactionTypeValue | ''
  productId: string
  batchId: string
  userId: string
  startDate: string
  endDate: string
}

/**
 * FR-MOV-04: counts of transactions by type. The backend returns them already
 * scoped to the current user when the requester is an employee, so no local
 * filtering is applied.
 */
export type MovementSummary = {
  total: number
  incoming: number
  outgoing: number
  losses: number
  adjustments: number
}
