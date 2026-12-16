import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { getToken, setToken } from '../auth/tokenStorage'
import { AUTH_EXPIRED_EVENT } from '../constants/events'
import { http } from './http'

const API = 'http://localhost:8000/api/v1'

const sources = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
beforeEach(() => window.localStorage.clear())

function spyOnExpiredEvent() {
  const listener = vi.fn()

  window.addEventListener(AUTH_EXPIRED_EVENT, listener)

  return listener
}

describe('http instance', () => {
  it('FR-DATA-01: usa VITE_API_BASE_URL como base de la instancia', () => {
    expect(http.defaults.baseURL).toBe(import.meta.env.VITE_API_BASE_URL)
    expect(http.defaults.baseURL).toBe(API)
  })

  it('FR-DATA-01: solo shared/api/http.ts crea la instancia de Axios', () => {
    const creators = Object.entries(sources)
      .filter(([path]) => !path.includes('.test.'))
      .filter(([, source]) => /\baxios\.create\s*\(/.test(source))
      .map(([path]) => path)

    expect(creators).toEqual(['/src/shared/api/http.ts'])
  })

  it('FR-DATA-01: inyecta Authorization: Bearer con el token guardado', async () => {
    setToken('token-secreto')
    let authorization: string | null = null

    server.use(
      mswHttp.get(`${API}/products`, ({ request }) => {
        authorization = request.headers.get('Authorization')

        return HttpResponse.json({ success: true, data: [] })
      }),
    )

    await http.get('/products')

    expect(authorization).toBe('Bearer token-secreto')
  })

  it('FR-DATA-01: no inyecta Authorization cuando no hay token', async () => {
    let authorization: string | null = 'sin-peticion'

    server.use(
      mswHttp.get(`${API}/products`, ({ request }) => {
        authorization = request.headers.get('Authorization')

        return HttpResponse.json({ success: true, data: [] })
      }),
    )

    await http.get('/products')

    expect(authorization).toBeNull()
  })

  it('FR-DATA-01: un 401 en una ruta protegida emite auth:expired', async () => {
    setToken('token-vencido')
    const onExpired = spyOnExpiredEvent()

    server.use(
      mswHttp.get(`${API}/products`, () =>
        HttpResponse.json(
          { success: false, message: 'Invalid authentication token.' },
          { status: 401 },
        ),
      ),
    )

    await expect(http.get('/products')).rejects.toThrow()

    expect(onExpired).toHaveBeenCalledTimes(1)
    expect(getToken()).toBeNull()
  })
})

describe('http 401 handling', () => {
  it('FR-AUTH-04: un 401 de un endpoint protegido limpia el token y emite auth:expired', async () => {
    setToken('expired-token')
    const onExpired = spyOnExpiredEvent()

    server.use(
      mswHttp.get(`${API}/products`, () =>
        HttpResponse.json(
          { success: false, message: 'Invalid authentication token.' },
          { status: 401 },
        ),
      ),
    )

    await expect(http.get('/products')).rejects.toThrow()

    expect(getToken()).toBeNull()
    expect(onExpired).toHaveBeenCalledTimes(1)
  })

  it('FR-AUTH-04: un 401 sin token adjunto no expira la sesión', async () => {
    const onExpired = spyOnExpiredEvent()

    server.use(
      mswHttp.get(`${API}/products`, () =>
        HttpResponse.json(
          { success: false, message: 'Authentication required.' },
          { status: 401 },
        ),
      ),
    )

    // A deliberate sign-out clears the token before the queries are torn down;
    // their late 401s must not be reported as an expired session.
    await expect(http.get('/products')).rejects.toThrow()

    expect(onExpired).not.toHaveBeenCalled()
  })

  it('FR-AUTH-04: el 401 de /token no se trata como sesión expirada', async () => {
    setToken('current-token')
    const onExpired = spyOnExpiredEvent()

    server.use(
      mswHttp.post(`${API}/token`, () =>
        HttpResponse.json(
          { success: false, message: 'Incorrect username or password' },
          { status: 401 },
        ),
      ),
    )

    await expect(
      http.post('/token', 'username=nadie&password=incorrecta', {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    ).rejects.toThrow()

    expect(getToken()).toBe('current-token')
    expect(onExpired).not.toHaveBeenCalled()
  })

  it('FR-AUTH-04: el 401 de /users/me durante la restauración no emite el evento', async () => {
    setToken('expired-token')
    const onExpired = spyOnExpiredEvent()

    server.use(
      mswHttp.get(`${API}/users/me`, () =>
        HttpResponse.json(
          { success: false, message: 'Invalid authentication token.' },
          { status: 401 },
        ),
      ),
    )

    await expect(http.get('/users/me')).rejects.toThrow()

    expect(onExpired).not.toHaveBeenCalled()
  })

  it('FR-AUTH-04: un 403 no limpia el token ni emite auth:expired', async () => {
    setToken('current-token')
    const onExpired = spyOnExpiredEvent()

    server.use(
      mswHttp.get(`${API}/reports/summary`, () =>
        HttpResponse.json(
          { success: false, message: 'Not enough permissions.' },
          { status: 403 },
        ),
      ),
    )

    await expect(http.get('/reports/summary')).rejects.toThrow()

    expect(getToken()).toBe('current-token')
    expect(onExpired).not.toHaveBeenCalled()
  })
})
