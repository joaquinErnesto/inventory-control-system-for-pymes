import { http } from '../../../shared/api/http'
import type { SearchParams, SortedListParams } from '../../../shared/api/queryKeys'
import type {
  ApiListResponse,
  ApiSuccessResponse,
} from '../../../shared/types/api'
import type {
  UserCreatePayload,
  UserDto,
  UserUpdatePayload,
} from '../types'

/**
 * `FR-USR-01`: admin-only, paginated and sorted.
 */
export async function fetchUsers(
  params: SortedListParams,
): Promise<ApiListResponse<UserDto>> {
  const { data } = await http.get<ApiListResponse<UserDto>>('/users/', {
    params,
  })

  return data
}

/**
 * `FR-USR-04` / B6: server-side username search. The endpoint only accepts
 * `q`, `skip` and `limit`, so no sorting parameters are sent.
 */
export async function searchUsers(
  params: SearchParams,
): Promise<ApiListResponse<UserDto>> {
  const { data } = await http.get<ApiListResponse<UserDto>>('/users/search/', {
    params,
  })

  return data
}

export async function fetchUser(id: number): Promise<UserDto> {
  const { data } = await http.get<ApiSuccessResponse<UserDto>>(`/users/${id}`)

  return data.data
}

/**
 * `FR-USR-02`: creates the account with the exact backend contract.
 */
export async function createUser(payload: UserCreatePayload): Promise<UserDto> {
  const { data } = await http.post<ApiSuccessResponse<UserDto>>(
    '/users/',
    payload,
  )

  return data.data
}

export async function updateUser(
  id: number,
  payload: UserUpdatePayload,
): Promise<UserDto> {
  const { data } = await http.put<ApiSuccessResponse<UserDto>>(
    `/users/${id}`,
    payload,
  )

  return data.data
}

/**
 * `FR-USR-03`: admin password change. It sends only `{ password }`.
 */
export async function changeUserPassword(
  id: number,
  password: string,
): Promise<void> {
  await http.put(`/users/${id}/password`, { password })
}
