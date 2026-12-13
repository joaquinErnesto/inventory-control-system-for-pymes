import {
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

const SUPPLIER_ERROR_MESSAGES: Record<string, string> = {
  'A supplier with this name already exists.':
    'Ya existe un proveedor con ese nombre.',
  'Supplier not found.': 'El proveedor ya no existe.',
}

/**
 * Translates the backend's rejection reasons for supplier writes while keeping
 * the generic Spanish fallbacks from `requestErrorMessage`.
 */
export function supplierRequestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)
  const knownMessage = SUPPLIER_ERROR_MESSAGES[apiError.message.trim()]

  return knownMessage ?? requestErrorMessage(error)
}
