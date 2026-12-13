import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../shared/auth/AuthProvider'
import type { UserRole } from '../shared/auth/types'
import { dashboardHandlers } from '../test/dashboardHandlers'
import { appRoutes } from './AppRoutes'

const server = setupServer(...dashboardHandlers)

function renderAt(pathname: string, role: UserRole | null) {
  if (role) {
    window.localStorage.setItem('baracoa.token', 'test-token')
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: [pathname] })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        loadSession={async () =>
          role
            ? {
                id: role === 'admin' ? 1 : 2,
                username: `${role}_test`,
                role,
              }
            : null
        }
      >
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )

  return router
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
beforeEach(() => {
  window.localStorage.clear()
})

describe('dashboard role guard', () => {
  it('FR-DASH-05: un empleado que entra por URL a /panel es redirigido a /operacion', async () => {
    const router = renderAt('/panel', 'employee')

    expect(
      await screen.findByRole('heading', { name: 'Operación' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/operacion')
    expect(
      screen.queryByRole('heading', { name: 'Panel' }),
    ).not.toBeInTheDocument()
  })

  it('FR-DASH-05: el admin sí puede abrir /panel', async () => {
    const router = renderAt('/panel', 'admin')

    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/panel')
  })

  it('FR-DASH-05: sin sesión, /panel manda al login', async () => {
    const router = renderAt('/panel', null)

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'))
  })
})

describe('receive inventory role guard', () => {
  it('FR-INV-03: un empleado no puede abrir /inventory/receive', async () => {
    const router = renderAt('/inventory/receive', 'employee')

    expect(
      await screen.findByRole('heading', { name: 'Operación' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/operacion')
    expect(
      screen.queryByRole('heading', { name: 'Recibir inventario' }),
    ).not.toBeInTheDocument()
  })

  it('FR-INV-03: el admin puede abrir /inventory/receive', async () => {
    const router = renderAt('/inventory/receive', 'admin')

    expect(
      await screen.findByRole('heading', { name: 'Recibir inventario' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/inventory/receive')
  })
})
