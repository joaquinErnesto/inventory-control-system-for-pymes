import { errorMessages, normalizeApiError } from '../../shared/api/errors'

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid credentials')
    this.name = 'InvalidCredentialsError'
  }
}

export function mapLoginError(error: unknown): string | null {
  if (error instanceof InvalidCredentialsError) {
    return errorMessages.invalidCredentials
  }

  const apiError = normalizeApiError(error)

  if (apiError.status === 422 && Object.keys(apiError.fields).length > 0) {
    return null
  }

  if (apiError.kind === 'network') {
    return errorMessages.network
  }

  return errorMessages.unexpected
}
