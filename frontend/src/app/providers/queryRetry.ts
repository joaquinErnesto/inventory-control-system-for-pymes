import { normalizeApiError } from '../../shared/api/errors'

const MAX_RETRIES = 2

/**
 * SPEC §5.4: only `500` and network failures are retried. A `403` (and every
 * other client error) must reach the user immediately, so React Query's
 * default retry policy cannot be used.
 */
export function shouldRetryQuery(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= MAX_RETRIES) {
    return false
  }

  const apiError = normalizeApiError(error)

  if (apiError.kind === 'network') {
    return true
  }

  return apiError.status >= 500
}
