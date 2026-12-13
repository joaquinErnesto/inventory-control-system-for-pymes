import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { loadSession } from '../features/auth/session'
import { http } from '../shared/api/http'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { dashboardHandlers } from '../test/dashboardHandlers'
import { appRouteChildren } from './AppRoutes'
import { RootRoute } from './RootRoute'

const API = 'http://localhost:8000/api/v1'

const meRequests: (string | null)[] = []

const USERS = {
  'valid-token': {
    id: 1,
    username: 'admin_user2',
    role: 'admin',
    created_at: '2026-12-01T09:00:00',
  },
  'employee-token': {
    id: 2,
    username: 'employee2',
    role: 'employee',
    created_at: '2026-12-01T09:00:00',
  },
} as const

const server = setupServer(
  ...dashboardHandlers,
  mswHttp.get(`${API}/users/me`, ({ request }) => {
    const authorization = request.headers.get('Authorization')
    const token = authorization?.startsWith('Bearer ')
      ? authorization.slice('Bearer '.length)
      : null
    const user = token ? USERS[token as keyof typeof USERS] : undefined

    meRequests.push(authorization)

    if (!user) {
      return HttpResponse.json(
        { success: false, message: 'Invalid authentication token.' },
        { status: 401 },
      )
    }

    return HttpResponse.json({
      success: true,
      data: user,
    })
  }),
)

function ExpiryProbe() {
  return (
    <button
      type="button"
      onClick={() => {
        void http.get('/probe').catch(() => {})
      }}
    >
      Disparar 401
    </button>
  )
}

function renderApp(initialPath: string, children: RouteObject[] = appRouteChildren) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter([{ element: <RootRoute />, children }], {
    initialEntries: [initialPath],
  })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider loadSession={loadSession}>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )

  return { queryClient, router }
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
beforeEach(() => {
  window.localStorage.clear()
  meRequests.length = 0
})

describe('session restore', () => {
  it('FR-AUTH-03: restaura la sesión con token válido sin mostrar el login', async () => {
    window.localStorage.setItem('baracoa.token', 'valid-token')

    renderApp('/panel')

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Iniciar sesión' })).not.toBeInTheDocument()

    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Iniciar sesión' })).not.toBeInTheDocument()
    expect(meRequests).toEqual(['Bearer valid-token'])
  })

  it('FR-AUTH-03: limpia el token y muestra el login si /users/me devuelve 401', async () => {
    window.localStorage.setItem('baracoa.token', 'expired-token')

    renderApp('/panel')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByText('Tu sesión expiró. Inicia sesión de nuevo.')).toBeInTheDocument()
    expect(window.localStorage.getItem('baracoa.token')).toBeNull()
  })

  it('FR-AUTH-03: sin token no consulta /users/me y abre el login sin aviso de expiración', async () => {
    renderApp('/panel')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(meRequests).toHaveLength(0)
    expect(screen.queryByText('Tu sesión expiró. Inicia sesión de nuevo.')).not.toBeInTheDocument()
  })
})

describe('authenticated redirect', () => {
  it('FR-AUTH-07: el admin autenticado que visita /login es redirigido a /panel', async () => {
    window.localStorage.setItem('baracoa.token', 'valid-token')

    const { router } = renderApp('/login')

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Iniciar sesión' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/panel')
  })

  it('FR-AUTH-07: el empleado autenticado que visita /login es redirigido a /operacion', async () => {
    window.localStorage.setItem('baracoa.token', 'employee-token')

    const { router } = renderApp('/login')

    expect(await screen.findByRole('heading', { name: 'Operación' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Iniciar sesión' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/operacion')
  })
})

describe('logout', () => {
  it('FR-AUTH-05: cerrar sesión limpia token, usuario y caché y navega a /login', async () => {
    window.localStorage.setItem('baracoa.token', 'valid-token')

    const { queryClient, router } = renderApp('/panel')

    await screen.findByRole('heading', { name: 'Panel' })
    queryClient.setQueryData(['user'], { id: 1 })

    await userEvent.setup().click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(window.localStorage.getItem('baracoa.token')).toBeNull()
    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(queryClient.getQueryData(['user'])).toBeUndefined()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toBe('')
    expect(screen.queryByText('Tu sesión expiró. Inicia sesión de nuevo.')).not.toBeInTheDocument()
  })
})

describe('session expiry', () => {
  it('FR-AUTH-04: un 401 limpia token, caché y redirige a /login?reason=expired', async () => {
    window.localStorage.setItem('baracoa.token', 'valid-token')
    server.use(
      mswHttp.get(`${API}/probe`, () =>
        HttpResponse.json(
          { success: false, message: 'Invalid authentication token.' },
          { status: 401 },
        ),
      ),
    )

    const { queryClient, router } = renderApp('/probe', [
      ...appRouteChildren,
      { path: '/probe', element: <ExpiryProbe /> },
    ])

    const button = await screen.findByRole('button', { name: 'Disparar 401' })

    queryClient.setQueryData(['user'], { id: 1 })

    await userEvent.setup().click(button)

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByText('Tu sesión expiró. Inicia sesión de nuevo.')).toBeInTheDocument()
    expect(window.localStorage.getItem('baracoa.token')).toBeNull()
    expect(queryClient.getQueryData(['user'])).toBeUndefined()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toBe('?reason=expired')
  })
})
