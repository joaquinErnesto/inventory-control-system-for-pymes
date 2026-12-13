import {
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

const INVENTORY_ERROR_MESSAGES: Record<string, string> = {
  'Initial quantity must be greater than zero.':
    'La cantidad inicial debe ser mayor que cero.',
  'Cost price cannot be negative.': 'El costo no puede ser negativo.',
  'Selling price cannot be negative.':
    'El precio de venta no puede ser negativo.',
  'Cannot delete a batch used in sales.':
    'No se puede eliminar el lote porque tiene ventas asociadas.',
  'Cannot delete a batch that has registered losses.':
    'No se puede eliminar el lote porque tiene pérdidas registradas.',
  'Cannot delete a batch because inventory transactions exist.':
    'No se puede eliminar el lote porque tiene movimientos de inventario.',
  'Inventory batch not found.': 'El lote ya no existe.',
}

const MISSING_PRODUCT_PATTERN = /^Product with ID \d+ does not exist\.$/
const MISSING_SUPPLIER_PATTERN = /^Supplier with ID \d+ does not exist\.$/

/**
 * Translates the backend's rejection reasons for inventory writes while
 * keeping the generic Spanish fallbacks from `requestErrorMessage`.
 */
export function inventoryRequestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)
  const backendMessage = apiError.message.trim()
  const knownMessage = INVENTORY_ERROR_MESSAGES[backendMessage]

  if (knownMessage) {
    return knownMessage
  }

  if (MISSING_PRODUCT_PATTERN.test(backendMessage)) {
    return 'El producto seleccionado ya no existe.'
  }

  if (MISSING_SUPPLIER_PATTERN.test(backendMessage)) {
    return 'El proveedor seleccionado ya no existe.'
  }

  return requestErrorMessage(error)
}
