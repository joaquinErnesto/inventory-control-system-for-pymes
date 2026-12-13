import type { UserRole } from '../../shared/auth/types'

/**
 * `FR-PROF-01`: `GET /users/me` returns the authenticated account with its
 * creation date. The API exposes no preferences.
 */
export type ProfileDto = {
  id: number
  username: string
  role: UserRole
  created_at: string
}

export type ProfileModel = {
  id: number
  username: string
  role: string
  createdAt: string
}
