export type ApiSuccessResponse<T> = {
  success: boolean
  data: T
}

export type PaginationMeta = {
  page: number
  page_size: number
  total_items: number
  total_pages: number
  has_next: boolean
  has_previous: boolean
}

export type ApiListResponse<T> = ApiSuccessResponse<T[]> & {
  pagination: PaginationMeta
}
