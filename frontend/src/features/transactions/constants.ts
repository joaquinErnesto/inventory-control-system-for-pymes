/**
 * `GET /inventory-transactions` only sorts by these fields in the backend.
 * Product, batch and user are not sortable, so the table must not offer them.
 */
export const MOVEMENT_SORT_FIELDS = [
  'performed_at',
  'transaction_type',
  'quantity_changed',
] as const

export type MovementSortField = (typeof MOVEMENT_SORT_FIELDS)[number]

export const DEFAULT_MOVEMENT_SORT: MovementSortField = 'performed_at'

export const MOVEMENT_PAGE_SIZE = 20

/**
 * B3: product, batch and user names are resolved with the existing catalog
 * endpoints. The backend caps pages at 100 records, which is the same limit
 * used by the inventory catalog resolver.
 */
export const MOVEMENT_CATALOG_LIMIT = 100

export const MOVEMENT_CATALOG_STALE_TIME = 5 * 60 * 1000

export function isMovementSortField(value: string): value is MovementSortField {
  return (MOVEMENT_SORT_FIELDS as readonly string[]).includes(value)
}
