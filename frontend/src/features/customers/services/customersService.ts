import { http } from '../../../shared/api/http'
import type {
  SearchParams,
  SortedListParams,
} from '../../../shared/api/queryKeys'
import type {
  ApiListResponse,
  ApiSuccessResponse,
} from '../../../shared/types/api'
import type { CustomerDto, CustomerPayload } from '../types'

export async function fetchCustomers(
  params: SortedListParams,
): Promise<ApiListResponse<CustomerDto>> {
  const { data } = await http.get<ApiListResponse<CustomerDto>>('/customers/', {
    params,
  })

  return data
}

export async function searchCustomers(
  params: SearchParams,
): Promise<ApiListResponse<CustomerDto>> {
  const { data } = await http.get<ApiListResponse<CustomerDto>>(
    '/customers/search/',
    { params },
  )

  return data
}

export async function createCustomer(
  payload: CustomerPayload,
): Promise<CustomerDto> {
  const { data } = await http.post<ApiSuccessResponse<CustomerDto>>(
    '/customers/',
    payload,
  )

  return data.data
}

export async function updateCustomer(
  id: number,
  payload: CustomerPayload,
): Promise<CustomerDto> {
  const { data } = await http.put<ApiSuccessResponse<CustomerDto>>(
    `/customers/${id}`,
    payload,
  )

  return data.data
}

export async function deleteCustomer(id: number): Promise<void> {
  await http.delete(`/customers/${id}`)
}
