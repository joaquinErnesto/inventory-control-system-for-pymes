import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { authContextValue } from '../test/auth'
import { dashboardHandlers } from '../test/dashboardHandlers'
import { AuthContext, type AuthContextValue } from '../shared/auth/authContext'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { appRoutes } from './AppRoutes'
import { HomeRedirect } from './HomeRedirect'

const server = setupServer(...dashboardHandlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function unauthenticatedValue(sessionExpired = false): AuthContextValue {
  return {
    user: null,
    status: 'unauthenticated',
    isAuthenticated: false,
    sessionExpired,
    signIn: () => {},
    signOut: () => {},
    expireSession: () => {},
  }
}

function renderHome(value: AuthContextValue) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <HomeRedirect /> },
      { path: '/panel', element: <h1>Panel</h1> },
      { path: '/operacion', element: <h1>Operación</h1> },
      { path: '/login', element: <h1>Iniciar sesión</h1> },
    ],
    { initialEntries: ['/'] },
  )

  render(
    <AuthContext.Provider value={value}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  )

  return router
}

function renderRootRoute(role: 'admin' | null) {
  if (role) {
    window.localStorage.setItem('baracoa.token', 'test-token')
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        loadSession={async () =>
          role ? { id: role === 'admin' ? 1 : 2, username: `${role}_test`, role } : null
        }
      >
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )

  return router
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('HomeRedirect', () => {
  it('FR-SHELL-07: el admin va a /panel', async () => {
    const router = renderHome(authContextValue('admin'))

    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/panel')
  })

  it('FR-SHELL-07: el empleado va a /operacion', async () => {
    const router = renderHome(authContextValue('employee'))

    expect(await screen.findByRole('heading', { name: 'Operación' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/operacion')
  })

  it('FR-SHELL-07: sin sesión la raíz abre el login', async () => {
    const router = renderHome(unauthenticatedValue())

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toBe('')
  })

  it('FR-SHELL-07: una sesión expirada conserva el motivo en el login', async () => {
    const router = renderHome(unauthenticatedValue(true))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toBe('?reason=expired')
  })

  it('FR-SHELL-07: la raíz de la aplicación usa el redirect por rol', async () => {
    const router = renderRootRoute('admin')

    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/panel')
  })

  it('FR-SHELL-07: sin sesión la raíz de la aplicación abre el login', async () => {
    const router = renderRootRoute(null)

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })
})
