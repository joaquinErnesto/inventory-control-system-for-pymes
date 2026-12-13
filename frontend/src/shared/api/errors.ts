import { isAxiosError } from 'axios'

export type ApiErrorKind = 'http' | 'network' | 'unknown'

export type ApiErrorFields = Record<string, string>

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number
  readonly fields: ApiErrorFields

  constructor(
    kind: ApiErrorKind,
    status: number,
    message: string,
    fields: ApiErrorFields = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.fields = fields
  }
}

export const errorMessages = {
  invalidCredentials: 'Usuario o contraseña incorrectos.',
  network: 'Sin conexión con el servidor. Inténtalo de nuevo.',
  unexpected: 'No se pudo iniciar sesión. Inténtalo de nuevo.',
  requestFailed: 'No se pudo completar la solicitud. Inténtalo de nuevo.',
  forbidden: 'No tienes permisos para esta acción.',
  notFound: 'El registro ya no existe.',
  server: 'Ocurrió un error en el servidor. Inténtalo de nuevo.',
} as const

type ErrorBody = {
  message?: unknown
  errors?: unknown
  detail?: unknown
}

const LOCATION_PREFIXES = new Set(['body', 'query', 'path', 'header', 'cookie'])

function normalizeFieldPath(field: string): string {
  const segments = field
    .split('->')
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0)

  if (segments.length > 1 && LOCATION_PREFIXES.has(segments[0].toLowerCase())) {
    segments.shift()
  }

  return segments.join('.')
}

function parseMessage(body: unknown): string {
  if (typeof body === 'object' && body !== null) {
    const { message, detail } = body as ErrorBody

    if (typeof message === 'string' && message.trim().length > 0) {
      return message
    }

    if (typeof detail === 'string' && detail.trim().length > 0) {
      return detail
    }
  }

  return errorMessages.requestFailed
}

function addField(fields: ApiErrorFields, rawField: unknown, rawMessage: unknown): void {
  if (typeof rawField !== 'string' || typeof rawMessage !== 'string') {
    return
  }

  const field = normalizeFieldPath(rawField)

  if (field) {
    fields[field] = rawMessage
  }
}

function parseFields(body: unknown): ApiErrorFields {
  if (typeof body !== 'object' || body === null) {
    return {}
  }

  const fields: ApiErrorFields = {}
  const { errors, detail } = body as ErrorBody

  if (Array.isArray(errors)) {
    for (const item of errors) {
      if (typeof item !== 'object' || item === null) {
        continue
      }

      const { field, message } = item as { field?: unknown; message?: unknown }

      addField(fields, field, message)
    }
  }

  if (Array.isArray(detail)) {
    for (const item of detail) {
      if (typeof item !== 'object' || item === null) {
        continue
      }

      const { loc, msg } = item as { loc?: unknown; msg?: unknown }

      if (!Array.isArray(loc)) {
        continue
      }

      addField(fields, loc.map(String).join(' -> '), msg)
    }
  }

  return fields
}

export function requestErrorMessage(error: unknown): string {
  const apiError = normalizeApiError(error)

  if (apiError.kind === 'network') {
    return errorMessages.network
  }

  switch (apiError.status) {
    case 403:
      return errorMessages.forbidden
    case 404:
      return errorMessages.notFound
    case 500:
      return errorMessages.server
    default:
      return errorMessages.requestFailed
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  if (!isAxiosError(error)) {
    return new ApiError('unknown', 0, errorMessages.requestFailed)
  }

  if (!error.response) {
    return new ApiError('network', 0, errorMessages.network)
  }

  const { status, data } = error.response

  return new ApiError('http', status, parseMessage(data), parseFields(data))
}
