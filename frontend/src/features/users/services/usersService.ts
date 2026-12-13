import { http } from '../../../shared/api/http'
import type { SortedListParams } from '../../../shared/api/queryKeys'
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
 * `FR-USR-01`: admin-only, paginated and sorted. The endpoint has no search
 * support usable from here (B6), so no search service is offered.
 */
export async function fetchUsers(
  params: SortedListParams,
): Promise<ApiListResponse<UserDto>> {
  const { data } = await http.get<ApiListResponse<UserDto>>('/users/', {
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
