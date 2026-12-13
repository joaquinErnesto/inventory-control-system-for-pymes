import type { UserRole } from '../../shared/auth/types'

/**
 * `FR-USR-01`: `GET /users` returns the user without any session field (P1),
 * so the list never shows one.
 */
export type UserDto = {
  id: number
  username: string
  role: UserRole
  created_at: string
}

export type UserRow = {
  id: number
  username: string
  role: string
  roleValue: UserRole
  createdAt: string
}

/**
 * `FR-USR-02`: `POST /users` also takes the password; `PUT /users/{id}` only
 * updates the username and the role.
 */
export type UserCreatePayload = {
  username: string
  role: UserRole
  password: string
}

export type UserUpdatePayload = {
  username: string
  role: UserRole
}

export type UserFormValues = {
  username: string
  role: string
  password: string
}

export type PasswordFormValues = {
  password: string
  confirm: string
}
