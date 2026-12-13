import type { UnitOfMeasureValue } from '../../shared/constants/enums'

export type { ProductFormValues } from './validators/productSchema'

export type ProductDto = {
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

export type ProductPayload = {
  category_id: number
  name: string
  description: string | null
  sku_or_barcode: string | null
  unit_of_measure: UnitOfMeasureValue
  base_price: string
  min_stock_threshold: number
  is_active: boolean
}

export type CategoryDto = {
  id: number
  name: string
  description: string | null
}

export type ProductMovementDto = {
  id: number
  product_id: number
  batch_id: number
  user_id: number
  quantity_changed: number
  transaction_type: string
  sale_id: number | null
  loss_id: number | null
  notes: string | null
  performed_at: string
}

export type ProductMovementRow = {
  id: number
  performedAt: string
  typeLabel: string
  quantity: number
  // B3: `/inventory-transactions` returns ids, not batch numbers or usernames.
  batchLabel: string
  userLabel: string
  notes: string | null
}

export type ProductRow = {
  id: number
  name: string
  sku: string | null
  categoryName: string | null
  unitLabel: string
  price: string
  stock: string
  minStockThreshold: number | null
  isActive: boolean | null
  statusLabel: string
}
