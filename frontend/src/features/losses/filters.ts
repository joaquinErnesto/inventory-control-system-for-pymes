import type { LossListParams, SortOrder } from '../../shared/api/queryKeys'
import { endOfDayParam, startOfDayParam } from '../../shared/lib/dates'
import { LOSS_PAGE_SIZE, type LossSortField } from './constants'
import type { LossFilterValues } from './types'

export const EMPTY_LOSS_FILTERS: LossFilterValues = {
  productId: '',
  reason: '',
  userId: '',
  startDate: '',
  endDate: '',
}

function toId(value: string): number | undefined {
  const id = Number.parseInt(value, 10)

  return Number.isInteger(id) && id > 0 ? id : undefined
}

/**
 * `B5`: translates the losses filter bar into the query parameters that
 * `GET /losses` supports. Empty controls are omitted so the backend receives
 * no filter at all, and the page never filters loaded records on the client.
 */
export function buildLossParams(
  filters: LossFilterValues,
  page: number,
  sort: LossSortField,
  order: SortOrder,
): LossListParams {
  const params: LossListParams = {
    skip: (page - 1) * LOSS_PAGE_SIZE,
    limit: LOSS_PAGE_SIZE,
    sort,
    order,
  }

  const productId = toId(filters.productId)

  if (productId !== undefined) {
    params.product_id = productId
  }

  if (filters.reason) {
    params.reason = filters.reason
  }

  const userId = toId(filters.userId)

  if (userId !== undefined) {
    params.user_id = userId
  }

  // Wall-clock boundaries, never `Z` or `toISOString()`.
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

export function hasActiveLossFilters(filters: LossFilterValues): boolean {
  return Object.values(filters).some((value) => value !== '')
}
