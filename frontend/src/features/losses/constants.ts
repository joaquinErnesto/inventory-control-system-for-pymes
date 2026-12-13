import type { LossReasonValue } from '../../shared/constants/enums'
import type { LossFormValues } from './types'

/**
 * `FR-LOSS-01`: `GET /losses` only sorts by these fields in the backend.
 */
export const LOSS_SORT_FIELDS = [
  'logged_at',
  'quantity_lost',
  'reason',
] as const

export type LossSortField = (typeof LOSS_SORT_FIELDS)[number]

export const DEFAULT_LOSS_SORT: LossSortField = 'logged_at'

export const LOSS_PAGE_SIZE = 20

/**
 * `FR-LOSS-03`: exact enum values accepted by the backend, in display order.
 * The Spanish labels live in `shared/constants/enums.ts`.
 */
export const LOSS_REASONS: readonly LossReasonValue[] = [
  'Expired',
  'Damaged',
  'Theft',
  'Other',
]

export const EMPTY_LOSS_FORM: LossFormValues = {
  batch_id: '',
  quantity_lost: '',
  reason: '',
  notes: '',
}

export const LOSS_NOTES_MAX_LENGTH = 500

/**
 * `FR-LOSS-02`: the product search and its batch list, mirroring the server
 * parameters the backend already supports (B2 closed).
 */
export const LOSS_SEARCH_DEBOUNCE_MS = 300

export const LOSS_SEARCH_LIMIT = 20

export const LOSS_BATCH_LIMIT = 100

/**
 * `FR-LOSS-06`: B3 names are resolved with the product, batch and user
 * catalogs, capped at the backend max page size.
 */
export const LOSS_CATALOG_LIMIT = 100

export const LOSS_CATALOG_STALE_TIME = 5 * 60 * 1000

export function isLossSortField(value: string): value is LossSortField {
  return (LOSS_SORT_FIELDS as readonly string[]).includes(value)
}

export function isLossReason(value: string): value is LossReasonValue {
  return (LOSS_REASONS as readonly string[]).includes(value)
}
