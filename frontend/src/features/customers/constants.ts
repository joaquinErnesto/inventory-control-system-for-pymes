import type { CustomerFormValues } from './types'

/**
 * `GET /customers` only supports sorting by name and created_at in the backend.
 * The list must never send anything outside this set.
 */
export const CUSTOMER_SORT_FIELDS = ['name', 'created_at'] as const

export type CustomerSortField = (typeof CUSTOMER_SORT_FIELDS)[number]

export const DEFAULT_CUSTOMER_SORT: CustomerSortField = 'name'

export const CUSTOMER_PAGE_SIZE = 20

/**
 * `FR-CUST-01`: the search endpoint caps its page at 50 results.
 */
export const CUSTOMER_SEARCH_LIMIT = 50

export const CUSTOMER_SEARCH_DEBOUNCE_MS = 300

export const EMPTY_CUSTOMER_FORM: CustomerFormValues = {
  name: '',
  identification_number: '',
  phone: '',
  email: '',
  address: '',
}

export function isCustomerSortField(value: string): value is CustomerSortField {
  return (CUSTOMER_SORT_FIELDS as readonly string[]).includes(value)
}
