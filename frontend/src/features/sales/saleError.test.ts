import { describe, expect, it } from 'vitest'
import { errorMessages } from '../../shared/api/errors'
import { saleErrorMessage } from './saleError'

function axiosErrorWithResponse(status: number, data: unknown) {
  return {
    isAxiosError: true,
    response: { status, data },
  }
}

describe('saleErrorMessage', () => {
  it('FR-SALES-09: muestra el mensaje de stock que devuelve el backend', () => {
    const message = saleErrorMessage(
      axiosErrorWithResponse(400, {
        success: false,
        message:
          'Insufficient total stock for Product ID 11. Requested: 2, Available: 1.',
      }),
    )

    expect(message).toBe(
      'No se pudo registrar la venta: Insufficient total stock for Product ID 11. Requested: 2, Available: 1.',
    )
  })

  it('FR-SALES-09: usa el mensaje traducido cuando el 400 no trae detalle', () => {
    expect(saleErrorMessage(axiosErrorWithResponse(400, null))).toBe(
      errorMessages.requestFailed,
    )
  })

  it('FR-SALES-09: mantiene los mensajes de servidor y de red', () => {
    expect(saleErrorMessage(axiosErrorWithResponse(500, null))).toBe(
      errorMessages.server,
    )

    expect(
      saleErrorMessage({ isAxiosError: true, response: undefined }),
    ).toBe(errorMessages.network)
  })
})
