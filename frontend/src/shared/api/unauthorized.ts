import { isAxiosError } from 'axios'
import { clearToken } from '../auth/tokenStorage'
import { AUTH_EXPIRED_EVENT } from '../constants/events'

const AUTH_ENDPOINTS = ['/token', '/users/me'] as const

function isAuthEndpoint(url: string | undefined): boolean {
  return AUTH_ENDPOINTS.some(
    (endpoint) => typeof url === 'string' && url.endsWith(endpoint),
  )
}

export function handleUnauthorized(error: unknown): void {
  if (
    !isAxiosError(error) ||
    error.response?.status !== 401 ||
    isAuthEndpoint(error.config?.url)
  ) {
    return
  }

  clearToken()
  window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
}
