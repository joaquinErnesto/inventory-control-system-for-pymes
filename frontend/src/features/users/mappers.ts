import type { UserRole } from '../../shared/auth/types'
import { ROLE_LABELS } from '../../shared/constants/enums'
import { formatDateTime } from '../../shared/lib/dates'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse } from '../../shared/types/api'
import type { UserDto, UserFormValues, UserRow } from './types'

export function roleLabel(role: string): string {
  return Object.hasOwn(ROLE_LABELS, role)
    ? ROLE_LABELS[role as UserRole]
    : '—'
}

/**
 * `FR-USR-01`: the list is a projection of `GET /users`. There is no session
 * column because the backend has no `last_login` (P1).
 */
export function mapUsers(response: ApiListResponse<UserDto>): PageModel<UserRow> {
  return mapPage(response, (user) => ({
    id: user.id,
    username: user.username,
    role: roleLabel(user.role),
    roleValue: user.role,
    createdAt: formatDateTime(user.created_at),
  }))
}

/**
 * `FR-USR-02`: the edit form never pre-fills the password.
 */
export function mapUserToForm(user: UserDto): UserFormValues {
  return {
    username: user.username,
    role: user.role,
    password: '',
  }
}
