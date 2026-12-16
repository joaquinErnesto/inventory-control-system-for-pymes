import { http } from '../../../shared/api/http'
import type { ApiSuccessResponse } from '../../../shared/types/api'
import type { OwnPasswordPayload, ProfileDto } from '../types'

/**
 * `FR-PROF-01`: the profile always reads the real account from
 * `GET /users/me`, never from a cached client object.
 */
export async function fetchProfile(): Promise<ProfileDto> {
  const { data } = await http.get<ApiSuccessResponse<ProfileDto>>('/users/me')

  return data.data
}

/**
 * `FR-PROF-02` / B8: sends only the two fields the endpoint accepts. The
 * backend derives the user from the token, so no identifier is sent.
 */
export async function changeOwnPassword(
  payload: OwnPasswordPayload,
): Promise<void> {
  await http.put('/users/me/password', payload)
}
