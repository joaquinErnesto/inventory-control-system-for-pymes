import { describe, expect, it } from 'vitest'
import { ApiError } from '../../shared/api/errors'
import { supplierRequestErrorMessage } from './errors'

describe('supplier errors', () => {
  it('FR-SUP-01: traduce el nombre duplicado del backend', () => {
    const error = new ApiError(
      'http',
      400,
      'A supplier with this name already exists.',
    )

    expect(supplierRequestErrorMessage(error)).toBe(
      'Ya existe un proveedor con ese nombre.',
    )
  })

  it('FR-SUP-01: traduce el proveedor inexistente', () => {
    const error = new ApiError('http', 404, 'Supplier not found.')

    expect(supplierRequestErrorMessage(error)).toBe(
      'El proveedor ya no existe.',
    )
  })

  it('FR-SUP-01: conserva el mensaje genérico para un 403', () => {
    const error = new ApiError('http', 403, 'Forbidden')

    expect(supplierRequestErrorMessage(error)).toBe(
      'No tienes permisos para esta acción.',
    )
  })
})
