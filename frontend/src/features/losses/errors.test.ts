import { describe, expect, it } from 'vitest'
import { errorMessages } from '../../shared/api/errors'
import { lossRequestErrorMessage } from './errors'

function axiosErrorWithResponse(status: number, data: unknown) {
  return {
    isAxiosError: true,
    response: { status, data },
  }
}

describe('lossRequestErrorMessage', () => {
  it('FR-LOSS-04: traduce el error de stock insuficiente del backend', () => {
    expect(
      lossRequestErrorMessage(
        axiosErrorWithResponse(400, {
          success: false,
          message: 'Insufficient stock to log this loss.',
        }),
      ),
    ).toBe('No hay stock suficiente en este lote para registrar la pérdida.')
  })

  it('FR-LOSS-04: traduce los demás rechazos del registro de pérdidas', () => {
    expect(
      lossRequestErrorMessage(
        axiosErrorWithResponse(400, {
          message: 'Quantity lost must be greater than zero.',
        }),
      ),
    ).toBe('La cantidad debe ser mayor que cero.')

    expect(
      lossRequestErrorMessage(
        axiosErrorWithResponse(404, { message: 'Batch not found.' }),
      ),
    ).toBe('El lote seleccionado ya no existe.')

    expect(
      lossRequestErrorMessage(
        axiosErrorWithResponse(400, {
          message: 'Cannot register losses for an inactive product.',
        }),
      ),
    ).toBe('No se pueden registrar pérdidas de un producto inactivo.')
  })

  it('FR-LOSS-04: mantiene los mensajes genéricos para todo lo demás', () => {
    expect(lossRequestErrorMessage(axiosErrorWithResponse(500, null))).toBe(
      errorMessages.server,
    )
    expect(
      lossRequestErrorMessage({ isAxiosError: true, response: undefined }),
    ).toBe(errorMessages.network)
  })
})
