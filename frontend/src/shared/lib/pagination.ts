import type { ApiListResponse, PaginationMeta } from '../types/api'

export type PaginationModel = {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

export type PageModel<T> = {
  items: T[]
  pagination: PaginationModel
}

export function mapPagination(dto: PaginationMeta): PaginationModel {
  return {
    page: dto.page,
    pageSize: dto.page_size,
    totalItems: dto.total_items,
    totalPages: dto.total_pages,
    hasNext: dto.has_next,
    hasPrevious: dto.has_previous,
  }
}

export function mapPage<DTO, Model>(
  response: ApiListResponse<DTO>,
  mapItem: (dto: DTO) => Model,
): PageModel<Model> {
  return {
    items: response.data.map((item) => mapItem(item)),
    pagination: mapPagination(response.pagination),
  }
}
