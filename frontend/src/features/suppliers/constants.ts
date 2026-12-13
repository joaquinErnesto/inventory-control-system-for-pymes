import type { SupplierFormValues } from './types'

/**
 * `GET /suppliers` only supports sorting by name and created_at in the backend.
 * The list must never send anything outside this set.
 */
export const SUPPLIER_SORT_FIELDS = ['name', 'created_at'] as const

export type SupplierSortField = (typeof SUPPLIER_SORT_FIELDS)[number]

export const DEFAULT_SUPPLIER_SORT: SupplierSortField = 'name'

export const SUPPLIER_PAGE_SIZE = 20

export const SUPPLIER_SEARCH_DEBOUNCE_MS = 300

export const EMPTY_SUPPLIER_FORM: SupplierFormValues = {
  name: '',
  contact_person: '',
  phone: '',
  email: '',
  address: '',
  is_active: true,
}

export function isSupplierSortField(value: string): value is SupplierSortField {
  return (SUPPLIER_SORT_FIELDS as readonly string[]).includes(value)
}
