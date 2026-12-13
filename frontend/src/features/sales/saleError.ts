import {
  errorMessages,
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

/**
 * `FR-SALES-09`: when the backend rejects the sale, the POS shows its own
 * message (for example insufficient stock) instead of a generic error, so the
 * cashier knows which batch ran out. Any other failure keeps the translated
 * message used across the application.
 */
export function saleErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)

  const hasBackendDetail =
    apiError.kind === 'http' &&
    apiError.status === 400 &&
    apiError.message !== errorMessages.requestFailed

  return hasBackendDetail
    ? `No se pudo registrar la venta: ${apiError.message}`
    : requestErrorMessage(error)
}
