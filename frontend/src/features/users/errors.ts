import {
  normalizeApiError,
  requestErrorMessage,
} from '../../shared/api/errors'

const USER_ERROR_MESSAGES: Record<string, string> = {
  'Username is already taken.': 'Ese nombre de usuario ya está en uso.',
  'Username already exists.': 'Ese nombre de usuario ya está en uso.',
  'User not found.': 'El usuario ya no existe.',
}

const DUPLICATE_USERNAME = /^username (?:is already taken|already exists)\.$/i

/**
 * `FR-USR-02`: the backend reports a duplicate username as a `400` with a
 * plain message, not as a field error. Detecting it lets the form attach the
 * message to the username input instead of a generic banner.
 */
export function isDuplicateUsernameError(error: unknown): boolean {
  return DUPLICATE_USERNAME.test(normalizeApiError(error).message.trim())
}

export function userRequestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)
  const knownMessage = USER_ERROR_MESSAGES[apiError.message.trim()]

  return knownMessage ?? requestErrorMessage(error)
}
