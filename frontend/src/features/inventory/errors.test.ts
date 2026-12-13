import { describe, expect, it } from 'vitest'
import { ApiError } from '../../shared/api/errors'
import { inventoryRequestErrorMessage } from './errors'

describe('inventoryRequestErrorMessage', () => {
  it('FR-INV-03: traduce las reglas de negocio del backend', () => {
    expect(
      inventoryRequestErrorMessage(
        new ApiError('http', 400, 'Initial quantity must be greater than zero.'),
      ),
    ).toBe('La cantidad inicial debe ser mayor que cero.')
    expect(
      inventoryRequestErrorMessage(
        new ApiError('http', 400, 'Cost price cannot be negative.'),
      ),
    ).toBe('El costo no puede ser negativo.')
    expect(
      inventoryRequestErrorMessage(
        new ApiError('http', 400, 'Selling price cannot be negative.'),
      ),
    ).toBe('El precio de venta no puede ser negativo.')
  })

  it('FR-INV-03: traduce product y supplier inexistentes', () => {
    expect(
      inventoryRequestErrorMessage(
        new ApiError('http', 400, 'Product with ID 11 does not exist.'),
      ),
    ).toBe('El producto seleccionado ya no existe.')
    expect(
      inventoryRequestErrorMessage(
        new ApiError('http', 400, 'Supplier with ID 4 does not exist.'),
      ),
    ).toBe('El proveedor seleccionado ya no existe.')
  })

  it('FR-INV-03: conserva los mensajes genéricos en español', () => {
    expect(
      inventoryRequestErrorMessage(
        new ApiError('http', 403, 'Administrator privileges required.'),
      ),
    ).toBe('No tienes permisos para esta acción.')
    expect(
      inventoryRequestErrorMessage(new ApiError('http', 400, 'Something else')),
    ).toBe('No se pudo completar la solicitud. Inténtalo de nuevo.')
  })

  it('FR-INV-08: traduce las restricciones al eliminar un lote', () => {
    expect(
      inventoryRequestErrorMessage(
        new ApiError('http', 400, 'Cannot delete a batch used in sales.'),
      ),
    ).toBe('No se puede eliminar el lote porque tiene ventas asociadas.')
    expect(
      inventoryRequestErrorMessage(
        new ApiError(
          'http',
          400,
          'Cannot delete a batch that has registered losses.',
        ),
      ),
    ).toBe('No se puede eliminar el lote porque tiene pérdidas registradas.')
    expect(
      inventoryRequestErrorMessage(
        new ApiError(
          'http',
          400,
          'Cannot delete a batch because inventory transactions exist.',
        ),
      ),
    ).toBe('No se puede eliminar el lote porque tiene movimientos de inventario.')
    expect(
      inventoryRequestErrorMessage(
        new ApiError('http', 404, 'Inventory batch not found.'),
      ),
    ).toBe('El lote ya no existe.')
  })
})
