import { isAxiosError } from 'axios'
import { clearToken } from '../auth/tokenStorage'
import { AUTH_EXPIRED_EVENT } from '../constants/events'

const AUTH_ENDPOINTS = ['/token', '/users/me'] as const

function isAuthEndpoint(url: string | undefined): boolean {
  return AUTH_ENDPOINTS.some(
    (endpoint) => typeof url === 'string' && url.endsWith(endpoint),
  )
}

/**
 * A 401 on a request that never carried a token is not an expired session: it
 * happens while the queries are torn down after a deliberate sign-out. Real
 * expiry always has an `Authorization` header attached.
 */
function carriedToken(error: unknown): boolean {
  if (!isAxiosError(error)) {
    return false
  }

  const headers = error.config?.headers

  if (!headers) {
    return false
  }

  if (typeof headers.get === 'function') {
    return Boolean(headers.get('Authorization'))
  }

  return Boolean((headers as Record<string, unknown>).Authorization)
}

export function handleUnauthorized(error: unknown): void {
  if (
    !isAxiosError(error) ||
    error.response?.status !== 401 ||
    isAuthEndpoint(error.config?.url) ||
    !carriedToken(error)
  ) {
    return
  }

  clearToken()
  window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
}
