import type {
  MovementListParams,
  SortOrder,
} from '../../shared/api/queryKeys'
import { endOfDayParam, startOfDayParam } from '../../shared/lib/dates'
import {
  MOVEMENT_PAGE_SIZE,
  type MovementSortField,
} from './constants'
import type { MovementFilterValues } from './types'

export const EMPTY_MOVEMENT_FILTERS: MovementFilterValues = {
  transactionType: '',
  productId: '',
  batchId: '',
  userId: '',
  startDate: '',
  endDate: '',
}

function toId(value: string): number | undefined {
  const id = Number.parseInt(value, 10)

  return Number.isInteger(id) && id > 0 ? id : undefined
}

/**
 * FR-MOV-01: translates the filter bar into the only query parameters that
 * `GET /inventory-transactions` supports. Empty controls are omitted so the
 * backend receives no filter at all.
 *
 * `sale_id` and `loss_id` are correlation filters without a selector on this
 * screen; the movements page filters by product, batch, user, type and date.
 */
export function buildMovementParams(
  filters: MovementFilterValues,
  page: number,
  sort: MovementSortField,
  order: SortOrder,
): MovementListParams {
  const params: MovementListParams = {
    skip: (page - 1) * MOVEMENT_PAGE_SIZE,
    limit: MOVEMENT_PAGE_SIZE,
    sort,
    order,
  }

  if (filters.transactionType) {
    params.transaction_type = filters.transactionType
  }

  const productId = toId(filters.productId)

  if (productId !== undefined) {
    params.product_id = productId
  }

  const batchId = toId(filters.batchId)

  if (batchId !== undefined) {
    params.batch_id = batchId
  }

  const userId = toId(filters.userId)

  if (userId !== undefined) {
    params.user_id = userId
  }

  // FR-MOV-02: wall-clock boundaries, never `Z` or `toISOString()`.
  const startDate = startOfDayParam(filters.startDate)

  if (startDate) {
    params.start_date = startDate
  }

  const endDate = endOfDayParam(filters.endDate)

  if (endDate) {
    params.end_date = endDate
  }

  return params
}

export function hasActiveMovementFilters(filters: MovementFilterValues): boolean {
  return Object.values(filters).some((value) => value !== '')
}
