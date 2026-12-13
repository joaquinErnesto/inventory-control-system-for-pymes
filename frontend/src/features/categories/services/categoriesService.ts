import { http } from '../../../shared/api/http'
import type { SortedListParams } from '../../../shared/api/queryKeys'
import type {
  ApiListResponse,
  ApiSuccessResponse,
} from '../../../shared/types/api'
import type { CategoryDto, CategoryPayload } from '../types'

export async function fetchCategories(
  params: SortedListParams,
): Promise<ApiListResponse<CategoryDto>> {
  const { data } = await http.get<ApiListResponse<CategoryDto>>('/categories/', {
    params,
  })

  return data
}

export async function createCategory(
  payload: CategoryPayload,
): Promise<CategoryDto> {
  const { data } = await http.post<ApiSuccessResponse<CategoryDto>>(
    '/categories/',
    payload,
  )

  return data.data
}

export async function updateCategory(
  id: number,
  payload: CategoryPayload,
): Promise<CategoryDto> {
  const { data } = await http.put<ApiSuccessResponse<CategoryDto>>(
    `/categories/${id}`,
    payload,
  )

  return data.data
}

export async function deleteCategory(id: number): Promise<void> {
  await http.delete(`/categories/${id}`)
}
