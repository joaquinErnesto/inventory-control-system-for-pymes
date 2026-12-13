/**
 * `GET /batches` only sorts by these fields in the backend.
 * `initial_quantity` and `batch_number` are not supported, so they are not
 * sortable in the UI.
 */
export const BATCH_SORT_FIELDS = [
  'received_date',
  'expiration_date',
  'current_quantity',
  'cost_price',
  'selling_price',
] as const

export type BatchSortField = (typeof BATCH_SORT_FIELDS)[number]

export const DEFAULT_BATCH_SORT: BatchSortField = 'received_date'

export const BATCH_PAGE_SIZE = 20

export const RECEIVE_SEARCH_LIMIT = 20

export const RECEIVE_SEARCH_DEBOUNCE_MS = 300

export const EMPTY_RECEIVE_FORM = {
  product_id: '',
  supplier_id: '',
  batch_number: '',
  initial_quantity: '',
  cost_price: '',
  selling_price: '',
  expiration_date: '',
  notes: '',
} as const

/**
 * B3: batch rows only carry product_id and supplier_id. The names are resolved
 * with the existing catalog endpoints, capped at the backend max page size.
 */
export const BATCH_CATALOG_LIMIT = 100

export function isBatchSortField(value: string): value is BatchSortField {
  return (BATCH_SORT_FIELDS as readonly string[]).includes(value)
}
