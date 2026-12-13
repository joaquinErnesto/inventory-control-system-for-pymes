import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InvalidCredentialsError } from '../errors'
import { fetchCurrentUser, requestToken } from './authService'

const httpMock = vi.hoisted(() => ({
  post: vi.fn(),
  get: vi.fn(),
}))

vi.mock('../../../shared/api/http', () => ({ http: httpMock }))

describe('authService', () => {
  beforeEach(() => {
    httpMock.post.mockReset()
    httpMock.get.mockReset()
  })

  it('FR-AUTH-01: envía las credenciales como form-urlencoded a POST /token', async () => {
    httpMock.post.mockResolvedValue({
      data: { access_token: 'signed-token', token_type: 'bearer' },
    })

    const token = await requestToken({
      username: 'admin_user2',
      password: 'p&ss word',
    })

    expect(httpMock.post).toHaveBeenCalledWith(
      '/token',
      'username=admin_user2&password=p%26ss+word',
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
    )
    expect(token).toEqual({ access_token: 'signed-token', token_type: 'bearer' })
  })

  it('FR-AUTH-01: obtiene el usuario actual desde GET /users/me', async () => {
    httpMock.get.mockResolvedValue({
      data: {
        success: true,
        data: {
          id: 1,
          username: 'admin_user2',
          role: 'admin',
          created_at: '2026-12-01T09:00:00',
        },
      },
    })

    const user = await fetchCurrentUser()

    expect(httpMock.get).toHaveBeenCalledWith('/users/me')
    expect(user).toEqual({
      id: 1,
      username: 'admin_user2',
      role: 'admin',
      created_at: '2026-12-01T09:00:00',
    })
  })

  it('FR-AUTH-02: convierte el 401 de /token en credenciales inválidas', async () => {
    httpMock.post.mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 401,
        data: { success: false, message: 'Incorrect username or password' },
      },
    })

    await expect(
      requestToken({ username: 'nadie', password: 'incorrecta' }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)
  })

  it('FR-AUTH-02: propaga fallos que no son credenciales inválidas', async () => {
    const networkError = { isAxiosError: true }

    httpMock.post.mockRejectedValue(networkError)

    await expect(
      requestToken({ username: 'admin_user2', password: 'admin1234' }),
    ).rejects.toBe(networkError)
  })
})
