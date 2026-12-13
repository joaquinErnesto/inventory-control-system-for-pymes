import type { CategoryFormValues } from './types'

/**
 * `GET /categories` only supports sorting by name in the backend. The list
 * must never send anything outside this set.
 */
export const CATEGORY_SORT_FIELDS = ['name'] as const

export type CategorySortField = (typeof CATEGORY_SORT_FIELDS)[number]

export const DEFAULT_CATEGORY_SORT: CategorySortField = 'name'

export const CATEGORY_PAGE_SIZE = 20

export const EMPTY_CATEGORY_FORM: CategoryFormValues = {
  name: '',
  description: '',
}

export function isCategorySortField(value: string): value is CategorySortField {
  return (CATEGORY_SORT_FIELDS as readonly string[]).includes(value)
}
