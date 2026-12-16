import type { UserRole } from '../../shared/auth/types'

/**
 * `FR-USR-01`: `GET /users` sorts by these two fields only.
 */
export const USER_SORT_FIELDS = ['username', 'created_at'] as const

export type UserSortField = (typeof USER_SORT_FIELDS)[number]

export const DEFAULT_USER_SORT: UserSortField = 'created_at'

export const USER_PAGE_SIZE = 20

/**
 * `FR-USR-04` / B6: the search endpoint takes `q`, `skip` and `limit` only.
 * Sorting stays disabled while a query is active.
 */
export const USER_SEARCH_LIMIT = 20

export const USER_SEARCH_DEBOUNCE_MS = 300

export const USERNAME_MIN_LENGTH = 3

export const USERNAME_MAX_LENGTH = 50

export { PASSWORD_MIN_LENGTH } from '../../shared/constants/validation'

export const USER_ROLES: readonly UserRole[] = ['admin', 'employee']

export const EMPTY_USER_FORM = {
  username: '',
  role: 'employee',
  password: '',
} as const

export function isUserSortField(value: string): value is UserSortField {
  return (USER_SORT_FIELDS as readonly string[]).includes(value)
}

export function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value)
}
