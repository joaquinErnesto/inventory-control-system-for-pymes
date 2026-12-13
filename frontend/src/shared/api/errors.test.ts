import { describe, expect, it } from 'vitest'
import { ApiError, normalizeApiError } from './errors'

function axiosErrorWithResponse(status: number, data: unknown) {
  return {
    isAxiosError: true,
    response: { status, data },
  }
}

describe('normalizeApiError', () => {
  it('FR-AUTH-02: conserva el status y el mensaje del backend', () => {
    const error = normalizeApiError(
      axiosErrorWithResponse(401, {
        success: false,
        message: 'Incorrect username or password',
      }),
    )

    expect(error.kind).toBe('http')
    expect(error.status).toBe(401)
    expect(error.message).toBe('Incorrect username or password')
  })

  it('FR-DATA-05: extrae los campos de un 422 y quita el prefijo de ubicación', () => {
    const error = normalizeApiError(
      axiosErrorWithResponse(422, {
        success: false,
        message: 'Validation error.',
        errors: [{ field: 'body -> username', message: 'field required' }],
      }),
    )

    expect(error.status).toBe(422)
    expect(error.fields).toEqual({ username: 'field required' })
  })

  it('FR-DATA-05: convierte los índices de listas en rutas de formulario', () => {
    const error = normalizeApiError(
      axiosErrorWithResponse(422, {
        success: false,
        message: 'Validation error.',
        errors: [
          { field: 'body -> items -> 0 -> quantity_sold', message: 'must be greater than 0' },
          { field: 'query -> skip', message: 'must be greater than or equal to 0' },
        ],
      }),
    )

    expect(error.fields).toEqual({
      'items.0.quantity_sold': 'must be greater than 0',
      skip: 'must be greater than or equal to 0',
    })
  })

  it('FR-DATA-05: acepta el formato crudo de FastAPI en detail', () => {
    const error = normalizeApiError(
      axiosErrorWithResponse(422, {
        detail: [
          { loc: ['body', 'base_price'], msg: 'Input should be greater than 0' },
          { loc: ['body', 'name'], msg: 'String should have at least 3 characters' },
        ],
      }),
    )

    expect(error.fields).toEqual({
      base_price: 'Input should be greater than 0',
      name: 'String should have at least 3 characters',
    })
  })

  it('FR-DATA-05: lee el mensaje de un detail de FastAPI en texto', () => {
    const error = normalizeApiError(
      axiosErrorWithResponse(400, {
        detail: 'A product with this SKU or barcode already exists.',
      }),
    )

    expect(error.status).toBe(400)
    expect(error.message).toBe(
      'A product with this SKU or barcode already exists.',
    )
    expect(error.fields).toEqual({})
  })

  it('FR-DATA-05: conserva el status, el mensaje y los campos en ApiError', () => {
    const fields = { username: 'El usuario es obligatorio' }
    const error = new ApiError('http', 422, 'Validation error.', fields)

    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('ApiError')
    expect(error.status).toBe(422)
    expect(error.message).toBe('Validation error.')
    expect(error.fields).toBe(fields)
    expect(normalizeApiError(error)).toBe(error)
  })

  it('FR-AUTH-02: marca como red un error sin respuesta', () => {
    const error = normalizeApiError({ isAxiosError: true })

    expect(error.kind).toBe('network')
    expect(error.status).toBe(0)
    expect(error.message).toBe('Sin conexión con el servidor. Inténtalo de nuevo.')
  })

  it('FR-AUTH-02: marca como desconocido un error que no viene de Axios', () => {
    const error = normalizeApiError(new Error('boom'))

    expect(error.kind).toBe('unknown')
    expect(error.status).toBe(0)
    expect(error.fields).toEqual({})
  })
})
