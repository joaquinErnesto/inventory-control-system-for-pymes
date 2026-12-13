import {
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

const LOSS_ERROR_MESSAGES: Record<string, string> = {
  'Batch not found.': 'El lote seleccionado ya no existe.',
  'Cannot register losses for an inactive product.':
    'No se pueden registrar pérdidas de un producto inactivo.',
  'Quantity lost must be greater than zero.':
    'La cantidad debe ser mayor que cero.',
  'Insufficient stock to log this loss.':
    'No hay stock suficiente en este lote para registrar la pérdida.',
  'Loss log not found.': 'El registro de pérdida ya no existe.',
}

/**
 * `FR-LOSS-04`: the backend validates the stock and the quantity again. Its
 * rejection reason is translated here instead of showing the raw English
 * message, keeping the generic Spanish fallbacks for everything else.
 */
export function lossRequestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)
  const knownMessage = LOSS_ERROR_MESSAGES[apiError.message.trim()]

  return knownMessage ?? requestErrorMessage(error)
}
