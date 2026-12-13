import { describe, expect, it } from 'vitest'
import { ApiError } from '../../shared/api/errors'
import {
  categoryDeleteErrorMessage,
  categoryRequestErrorMessage,
} from './errors'

describe('category errors', () => {
  it('FR-CAT-01: traduce el nombre duplicado del backend', () => {
    const error = new ApiError(
      'http',
      400,
      'A category with this name already exists.',
    )

    expect(categoryRequestErrorMessage(error)).toBe(
      'Ya existe una categoría con ese nombre.',
    )
  })

  it('FR-CAT-04: explica la eliminación bloqueada en vez de mostrar el 500', () => {
    const error = new ApiError('http', 500, 'A database error occurred.')

    expect(categoryDeleteErrorMessage(error)).toBe(
      'No se puede eliminar: tiene productos asociados.',
    )
  })

  it('FR-CAT-04: conserva el mensaje de un 404 al eliminar', () => {
    const error = new ApiError('http', 404, 'Category not found.')

    expect(categoryDeleteErrorMessage(error)).toBe(
      'La categoría ya no existe.',
    )
  })
})
