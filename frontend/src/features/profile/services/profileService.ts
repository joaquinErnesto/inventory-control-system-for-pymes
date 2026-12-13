import { http } from '../../../shared/api/http'
import type { ApiSuccessResponse } from '../../../shared/types/api'
import type { ProfileDto } from '../types'

/**
 * `FR-PROF-01`: the profile always reads the real account from
 * `GET /users/me`, never from a cached client object.
 */
export async function fetchProfile(): Promise<ProfileDto> {
  const { data } = await http.get<ApiSuccessResponse<ProfileDto>>('/users/me')

  return data.data
}
