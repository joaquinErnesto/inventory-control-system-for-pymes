import { describe, expect, it } from 'vitest'
import type { ApiListResponse } from '../../shared/types/api'
import {
  mapCategories,
  mapCategoryFormToPayload,
  mapCategoryToForm,
} from './mappers'
import type { CategoryDto } from './types'

function category(overrides: Partial<CategoryDto> = {}): CategoryDto {
  return {
    id: 3,
    name: 'Despensa',
    description: 'Arroz, aceite y conservas.',
    product_count: 12,
    ...overrides,
  }
}

function listResponse(data: CategoryDto[]): ApiListResponse<CategoryDto> {
  return {
    success: true,
    data,
    pagination: {
      page: 2,
      page_size: 20,
      total_items: 45,
      total_pages: 3,
      has_next: true,
      has_previous: true,
    },
  }
}

describe('categories mappers', () => {
  it('FR-CAT-02: conserva la paginación del servidor y no cuenta filas', () => {
    const page = mapCategories(listResponse([category()]))

    expect(page.pagination.totalItems).toBe(45)
    expect(page.pagination.page).toBe(2)
    expect(page.pagination.totalPages).toBe(3)
    expect(page.items).toHaveLength(1)
  })

  it('FR-CAT-03: la columna Productos usa el product_count del backend', () => {
    const page = mapCategories(listResponse([category()]))

    expect(page.items[0].productsLabel).toBe('12')
  })

  it('FR-CAT-01: mapea la categoría al formulario y de vuelta al payload', () => {
    const form = mapCategoryToForm(category({ description: null }))

    expect(form).toEqual({
      name: 'Despensa',
      description: '',
    })

    expect(
      mapCategoryFormToPayload({
        name: '  Bebidas  ',
        description: '   ',
      }),
    ).toEqual({
      name: 'Bebidas',
      description: null,
    })

    expect(
      mapCategoryFormToPayload({
        name: 'Lácteos',
        description: '  Leche y yogur.  ',
      }),
    ).toEqual({
      name: 'Lácteos',
      description: 'Leche y yogur.',
    })
  })
})
