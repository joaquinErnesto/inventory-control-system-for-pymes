import {
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

const PROFILE_ERROR_MESSAGES: Record<string, string> = {
  'Current password is incorrect.': 'La contraseña actual no es correcta.',
  'New password must be different from the current password.':
    'La nueva contraseña debe ser distinta de la actual.',
}

/**
 * `FR-PROF-02`: the backend reports a wrong current password or an unchanged
 * new password as a `400` with a plain message. Translate the two known
 * messages and keep the generic fallback for everything else.
 */
export function profileRequestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)
  const knownMessage = PROFILE_ERROR_MESSAGES[apiError.message.trim()]

  return knownMessage ?? requestErrorMessage(error)
}
