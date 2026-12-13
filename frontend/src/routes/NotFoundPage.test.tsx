import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../shared/auth/AuthProvider'
import type { UserRole } from '../shared/auth/types'
import { appRoutes } from './AppRoutes'

function renderUnknownRoute(role: UserRole | null) {
  if (role) {
    window.localStorage.setItem('baracoa.token', 'test-token')
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/ruta-desconocida'] })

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
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('NotFoundPage', () => {
  it('FR-SHELL-05: una ruta desconocida muestra el 404 dentro del shell', async () => {
    renderUnknownRoute('admin')

    const heading = await screen.findByRole('heading', { name: 'Página no encontrada' })

    expect(heading).toBeInTheDocument()
    expect(screen.getByText('/ruta-desconocida')).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Barra lateral' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al panel' })).toHaveAttribute('href', '/panel')
  })

  it('FR-SHELL-05: el empleado vuelve a su operación desde el 404', async () => {
    renderUnknownRoute('employee')

    expect(
      await screen.findByRole('heading', { name: 'Página no encontrada' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a operación' })).toHaveAttribute(
      'href',
      '/operacion',
    )
  })

  it('FR-SHELL-05: sin sesión el 404 es público y ofrece el login', async () => {
    renderUnknownRoute(null)

    const heading = await screen.findByRole('heading', { name: 'Página no encontrada' })
    const page = heading.closest('main')

    expect(page).not.toBeNull()
    expect(within(page as HTMLElement).getByText('/ruta-desconocida')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a iniciar sesión' })).toHaveAttribute(
      'href',
      '/login',
    )
    expect(
      screen.queryByRole('complementary', { name: 'Barra lateral' }),
    ).not.toBeInTheDocument()
  })
})
