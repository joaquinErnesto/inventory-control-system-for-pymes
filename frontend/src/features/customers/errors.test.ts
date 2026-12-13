import { describe, expect, it } from 'vitest'
import { ApiError } from '../../shared/api/errors'
import { customerRequestErrorMessage } from './errors'

describe('customer errors', () => {
  it('FR-CUST-01: traduce la identificación duplicada del backend', () => {
    const error = new ApiError(
      'http',
      400,
      'A customer with this identification number already exists.',
    )

    expect(customerRequestErrorMessage(error)).toBe(
      'Ya existe un cliente con esa identificación.',
    )
  })

  it('FR-CUST-01: traduce el cliente inexistente', () => {
    const error = new ApiError('http', 404, 'Customer not found.')

    expect(customerRequestErrorMessage(error)).toBe('El cliente ya no existe.')
  })

  it('FR-CUST-01: conserva el mensaje genérico para un 403', () => {
    const error = new ApiError('http', 403, 'Forbidden')

    expect(customerRequestErrorMessage(error)).toBe(
      'No tienes permisos para esta acción.',
    )
  })
})
