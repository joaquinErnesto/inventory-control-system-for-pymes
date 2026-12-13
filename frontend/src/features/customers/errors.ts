import {
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

const CUSTOMER_ERROR_MESSAGES: Record<string, string> = {
  'A customer with this identification number already exists.':
    'Ya existe un cliente con esa identificación.',
  'Customer not found.': 'El cliente ya no existe.',
}

/**
 * Translates the backend's rejection reasons for customer writes while keeping
 * the generic Spanish fallbacks from `requestErrorMessage`.
 */
export function customerRequestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)
  const knownMessage = CUSTOMER_ERROR_MESSAGES[apiError.message.trim()]

  return knownMessage ?? requestErrorMessage(error)
}
