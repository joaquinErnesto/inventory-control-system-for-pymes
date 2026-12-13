import type { UserRole } from '../../shared/auth/types'

export type LoginCredentials = {
  username: string
  password: string
}

export type TokenResponse = {
  access_token: string
  token_type: string
}

export type CurrentUserResponse = {
  id: number
  username: string
  role: UserRole
  created_at: string
}
