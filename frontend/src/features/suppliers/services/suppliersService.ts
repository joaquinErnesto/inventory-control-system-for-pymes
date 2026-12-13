import { http } from '../../../shared/api/http'
import type {
  SearchParams,
  SortedListParams,
} from '../../../shared/api/queryKeys'
import type {
  ApiListResponse,
  ApiSuccessResponse,
} from '../../../shared/types/api'
import type { SupplierDto, SupplierPayload } from '../types'

export async function fetchSuppliers(
  params: SortedListParams,
): Promise<ApiListResponse<SupplierDto>> {
  const { data } = await http.get<ApiListResponse<SupplierDto>>('/suppliers/', {
    params,
  })

  return data
}

export async function searchSuppliers(
  params: SearchParams,
): Promise<ApiListResponse<SupplierDto>> {
  const { data } = await http.get<ApiListResponse<SupplierDto>>(
    '/suppliers/search/',
    { params },
  )

  return data
}

export async function createSupplier(
  payload: SupplierPayload,
): Promise<SupplierDto> {
  const { data } = await http.post<ApiSuccessResponse<SupplierDto>>(
    '/suppliers/',
    payload,
  )

  return data.data
}

export async function updateSupplier(
  id: number,
  payload: SupplierPayload,
): Promise<SupplierDto> {
  const { data } = await http.put<ApiSuccessResponse<SupplierDto>>(
    `/suppliers/${id}`,
    payload,
  )

  return data.data
}

export async function deleteSupplier(id: number): Promise<void> {
  await http.delete(`/suppliers/${id}`)
}
