import { getToken } from '../../shared/auth/tokenStorage'
import type { AuthUser } from '../../shared/auth/types'
import { mapCurrentUser } from './mappers'
import { fetchCurrentUser } from './services/authService'

export async function loadSession(): Promise<AuthUser | null> {
  if (!getToken()) {
    return null
  }

  return mapCurrentUser(await fetchCurrentUser())
}
