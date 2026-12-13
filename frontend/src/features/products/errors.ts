import {
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

const PRODUCT_ERROR_MESSAGES: Record<string, string> = {
  'A product with this SKU or barcode already exists.':
    'Ya existe un producto con este SKU o código de barras.',
  'Product not found.': 'El producto ya no existe.',
  'This product cannot be deleted because it is referenced by inventory, sales or transactions.':
    'No se puede eliminar: tiene lotes, ventas o movimientos asociados.',
}

const MISSING_CATEGORY_PATTERN = /^Category with ID \d+ does not exist\.$/

/**
 * Translates the backend's rejection reasons for product writes while keeping
 * the generic Spanish fallbacks from `requestErrorMessage`.
 */
export function productRequestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)
  const backendMessage = apiError.message.trim()
  const knownMessage = PRODUCT_ERROR_MESSAGES[backendMessage]

  if (knownMessage) {
    return knownMessage
  }

  if (MISSING_CATEGORY_PATTERN.test(backendMessage)) {
    return 'La categoría seleccionada no existe.'
  }

  return requestErrorMessage(error)
}
