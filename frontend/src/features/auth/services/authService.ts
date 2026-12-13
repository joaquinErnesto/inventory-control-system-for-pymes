import { normalizeApiError } from '../../../shared/api/errors'
import { http } from '../../../shared/api/http'
import type { ApiSuccessResponse } from '../../../shared/types/api'
import { InvalidCredentialsError } from '../errors'
import type { CurrentUserResponse, LoginCredentials, TokenResponse } from '../types'

export async function requestToken(credentials: LoginCredentials): Promise<TokenResponse> {
  const body = new URLSearchParams({
    username: credentials.username,
    password: credentials.password,
  }).toString()

  try {
    const { data } = await http.post<TokenResponse>('/token', body, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })

    return data
  } catch (error) {
    if (normalizeApiError(error).status === 401) {
      throw new InvalidCredentialsError()
    }

    throw error
  }
}

export async function fetchCurrentUser(): Promise<CurrentUserResponse> {
  const { data } = await http.get<ApiSuccessResponse<CurrentUserResponse>>('/users/me')

  return data.data
}
