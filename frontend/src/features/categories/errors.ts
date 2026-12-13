import {
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

const CATEGORY_ERROR_MESSAGES: Record<string, string> = {
  'A category with this name already exists.':
    'Ya existe una categoría con ese nombre.',
  'Category not found.': 'La categoría ya no existe.',
}

const CATEGORY_DELETE_ERROR_MESSAGE =
  'No se puede eliminar: tiene productos asociados.'

/**
 * Translates the backend's rejection reasons for category writes while keeping
 * the generic Spanish fallbacks from `requestErrorMessage`.
 */
export function categoryRequestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)
  const knownMessage = CATEGORY_ERROR_MESSAGES[apiError.message.trim()]

  return knownMessage ?? requestErrorMessage(error)
}

/**
 * `FR-CAT-04`: deleting a category in use fails with the backend's generic
 * database error (500). The UI must explain the real cause instead of showing
 * the raw failure.
 */
export function categoryDeleteErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)

  if (apiError.kind === 'http' && apiError.status === 500) {
    return CATEGORY_DELETE_ERROR_MESSAGE
  }

  return categoryRequestErrorMessage(error)
}
