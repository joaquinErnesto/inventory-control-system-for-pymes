import { describe, expect, it } from 'vitest'
import { ApiError } from '../../shared/api/errors'
import { productRequestErrorMessage } from './errors'

describe('productRequestErrorMessage', () => {
  it('FR-PROD-06: traduce el bloqueo por integridad del backend', () => {
    const error = new ApiError(
      'http',
      400,
      'This product cannot be deleted because it is referenced by inventory, sales or transactions.',
    )

    expect(productRequestErrorMessage(error)).toBe(
      'No se puede eliminar: tiene lotes, ventas o movimientos asociados.',
    )
  })

  it('FR-PROD-04: traduce el SKU duplicado y la categoría inexistente', () => {
    expect(
      productRequestErrorMessage(
        new ApiError(
          'http',
          400,
          'A product with this SKU or barcode already exists.',
        ),
      ),
    ).toBe('Ya existe un producto con este SKU o código de barras.')

    expect(
      productRequestErrorMessage(
        new ApiError('http', 400, 'Category with ID 9 does not exist.'),
      ),
    ).toBe('La categoría seleccionada no existe.')
  })

  it('FR-PROD-04: cae a los mensajes genéricos en español', () => {
    expect(
      productRequestErrorMessage(new ApiError('http', 403, 'Forbidden')),
    ).toBe('No tienes permisos para esta acción.')
    expect(
      productRequestErrorMessage(new ApiError('http', 400, 'Something else')),
    ).toBe('No se pudo completar la solicitud. Inténtalo de nuevo.')
  })
})
