import type { UnitOfMeasureValue } from '../../shared/constants/enums'

export type InventoryBatchDto = {
  id: number
  product_id: number
  supplier_id: number | null
  batch_number: string | null
  initial_quantity: number
  current_quantity: number
  cost_price: string
  selling_price: string
  expiration_date: string | null
  notes: string | null
  created_by_user_id: number
  received_date: string
  // B3: display names resolved by the backend joins.
  product_name: string
  supplier_name: string | null
}

/**
 * FR-INV-02: filter-bar state. Values stay as strings because they come from
 * native controls; `buildBatchListParams` decides which ones reach the API.
 */
export type BatchFilterValues = {
  supplierId: string
  hasStock: boolean
  expiresBefore: string
}

/**
 * Minimal shape shared by `GET /products` and `GET /suppliers` when they are
 * used as catalogs to resolve names (B3).
 */
export type CatalogItemDto = {
  id: number
  name: string
}

export type InventoryBatchRow = {
  id: number
  batchNumber: string | null
  productName: string | null
  supplierName: string | null
  receivedAt: string
  expiresAt: string | null
  initialQuantity: number
  currentQuantity: number
  costPrice: string
  sellingPrice: string
}

/**
 * FR-INV-05: the receiving flow lands here. Product, supplier and audit are
 * added by FR-INV-06, so this model intentionally carries the batch only.
 */
export type InventoryBatchDetail = {
  id: number
  batchNumber: string | null
  productName: string | null
  supplierName: string | null
  receivedAt: string
  expiresAt: string | null
  initialQuantity: number
  currentQuantity: number
  costPrice: string
  sellingPrice: string
  notes: string | null
}

export type InventoryBatchPayload = {
  product_id: number
  supplier_id: number | null
  batch_number: string | null
  initial_quantity: number
  cost_price: string
  selling_price: string
  expiration_date: string | null
  notes: string | null
}

export type ProductSearchDto = {
  id: number
  name: string
  sku_or_barcode: string | null
  unit_of_measure: UnitOfMeasureValue
}

export type SupplierSearchDto = {
  id: number
  name: string
  contact_person: string | null
  phone: string | null
}

export type CatalogOption = {
  id: number
  name: string
  detail: string | null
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

export type BatchAuditDto = {
  batch_id: number
  product_name: string
  batch_number: string | null
  initial_quantity: number
  current_quantity: number
  audit_trail: BatchAuditTransactionDto[]
}

export type BatchAuditRow = {
  id: string
  performedAt: string
  typeLabel: string
  quantity: number
  quantityLabel: string
  balanceLabel: string
  notes: string | null
}

export type ReceiveSummary = {
  quantityLabel: string
  unitCostLabel: string
  totalInvestmentLabel: string
  unitMarginLabel: string
  marginPercentLabel: string
}

export type { ReceiveBatchFormValues } from './validators/receiveBatchSchema'

