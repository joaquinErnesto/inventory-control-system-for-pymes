import type { SaleListParams, SortOrder } from '../../shared/api/queryKeys'
import { endOfDayParam, startOfDayParam } from '../../shared/lib/dates'
import { SALES_PAGE_SIZE, type SalesSortField } from './constants'
import type { SaleFilterValues } from './types'

export const EMPTY_SALE_FILTERS: SaleFilterValues = {
  customerId: '',
  paymentMethod: '',
  paymentStatus: '',
  startDate: '',
  endDate: '',
}

function toId(value: string): number | undefined {
  const id = Number.parseInt(value, 10)

  return Number.isInteger(id) && id > 0 ? id : undefined
}

/**
 * `B5`: translates the sales filter bar into the query parameters that
 * `GET /sales` supports. Empty controls are omitted so the backend receives no
 * filter at all, and the page never filters a loaded page on the client.
 */
export function buildSaleParams(
  filters: SaleFilterValues,
  page: number,
  sort: SalesSortField,
  order: SortOrder,
): SaleListParams {
  const params: SaleListParams = {
    skip: (page - 1) * SALES_PAGE_SIZE,
    limit: SALES_PAGE_SIZE,
    sort,
    order,
  }

  const customerId = toId(filters.customerId)

  if (customerId !== undefined) {
    params.customer_id = customerId
  }

  if (filters.paymentMethod) {
    params.payment_method = filters.paymentMethod
  }

  if (filters.paymentStatus) {
    params.payment_status = filters.paymentStatus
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

export function hasActiveSaleFilters(filters: SaleFilterValues): boolean {
  return Object.values(filters).some((value) => value !== '')
}
