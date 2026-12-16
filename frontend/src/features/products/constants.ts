import type { ProductFormValues } from './types'

/**
 * Sort fields allowed by `GET /products` in the backend. The list must never
 * send anything outside this set; adding a field here requires a backend change.
 */
export const PRODUCT_SORT_FIELDS = [
  'name',
  'base_price',
  'created_at',
  'min_stock_threshold',
  'stock',
] as const

export type ProductSortField = (typeof PRODUCT_SORT_FIELDS)[number]

export const DEFAULT_PRODUCT_SORT: ProductSortField = 'name'

export const PRODUCT_PAGE_SIZE = 20

/** `FR-PROD-03` requires a 300 ms debounce before calling `/products/search/`. */
export const PRODUCT_SEARCH_DEBOUNCE_MS = 300

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: '',
  category_id: '',
  description: '',
  sku_or_barcode: '',
  unit_of_measure: 'Units',
  base_price: '',
  min_stock_threshold: '0',
  is_active: true,
}

export function isProductSortField(value: string): value is ProductSortField {
  return (PRODUCT_SORT_FIELDS as readonly string[]).includes(value)
}
