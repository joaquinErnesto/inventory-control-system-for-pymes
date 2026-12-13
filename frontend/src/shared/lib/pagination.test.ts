import { describe, expect, it, vi } from 'vitest'
import type { ApiListResponse, PaginationMeta } from '../types/api'
import { mapPage, mapPagination } from './pagination'

const paginationDto: PaginationMeta = {
  page: 2,
  page_size: 20,
  total_items: 45,
  total_pages: 3,
  has_next: true,
  has_previous: true,
}

describe('mapPagination', () => {
  it('FR-DATA-06: convierte la metadata del backend al modelo de la tabla', () => {
    expect(mapPagination(paginationDto)).toEqual({
      page: 2,
      pageSize: 20,
      totalItems: 45,
      totalPages: 3,
      hasNext: true,
      hasPrevious: true,
    })
  })
})

describe('mapPage', () => {
  it('FR-DATA-06: mapea cada DTO y conserva la paginación del servidor', () => {
    const response: ApiListResponse<{ id: number; name: string }> = {
      success: true,
      data: [
        { id: 1, name: 'Arroz' },
        { id: 2, name: 'Frijol' },
      ],
      pagination: paginationDto,
    }
    const mapItem = vi.fn((dto: { id: number; name: string }) => ({
      id: dto.id,
      label: dto.name,
    }))

    const page = mapPage(response, mapItem)

    expect(page.items).toEqual([
      { id: 1, label: 'Arroz' },
      { id: 2, label: 'Frijol' },
    ])
    expect(page.pagination.totalItems).toBe(45)
    expect(mapItem).toHaveBeenCalledTimes(2)
  })

  it('FR-DATA-06: una página vacía conserva la metadata real', () => {
    const page = mapPage(
      {
        success: true,
        data: [],
        pagination: { ...paginationDto, total_items: 0, total_pages: 0, has_next: false },
      },
      (dto: unknown) => dto,
    )

    expect(page.items).toEqual([])
    expect(page.pagination.totalItems).toBe(0)
    expect(page.pagination.totalPages).toBe(0)
  })

  it('FR-DATA-06: no muta la respuesta del backend', () => {
    const response: ApiListResponse<{ id: number }> = {
      success: true,
      data: [{ id: 1 }],
      pagination: paginationDto,
    }
    const snapshot = structuredClone(response)

    mapPage(response, (dto) => ({ id: dto.id * 2 }))

    expect(response).toEqual(snapshot)
  })
})
