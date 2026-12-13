import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { appRoutes } from '../routes/AppRoutes'
import { AuthContext } from '../shared/auth/authContext'
import { AuthProvider } from '../shared/auth/AuthProvider'
import type { UserRole } from '../shared/auth/types'
import { authContextValue } from '../test/auth'
import { dashboardHandlers } from '../test/dashboardHandlers'
import { AppLayout } from './AppLayout'

const server = setupServer(...dashboardHandlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function renderShellContent(role: UserRole = 'admin') {
  const queryClient = new QueryClient()
  const router = createMemoryRouter([
    {
      element: <AppLayout />,
      children: [{ index: true, element: <p>Contenido de la página</p> }],
    },
  ])

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authContextValue(role)}>
        <RouterProvider router={router} />
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

function renderAuthenticatedPanel() {
  window.localStorage.setItem('baracoa.token', 'test-token')

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/panel'] })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        loadSession={async () => ({ id: 1, username: 'admin_test', role: 'admin' })}
      >
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('AppLayout', () => {
  it('FR-SHELL-01: usa una barra lateral de 240 px, una barra superior de 64 px y un contenedor de contenido', () => {
    renderShellContent()

    const sidebar = screen.getByRole('complementary', { name: 'Barra lateral' })
    const topbar = screen.getByRole('banner')
    const content = screen.getByRole('main')

    expect(sidebar).toHaveClass('w-[240px]')
    expect(topbar).toHaveClass('h-16')
    expect(content).toHaveTextContent('Contenido de la página')
    expect(
      within(sidebar).getByRole('navigation', { name: 'Navegación principal' }),
    ).toBeInTheDocument()
  })

  it('FR-SHELL-01: las páginas autenticadas se renderizan dentro de un único shell', async () => {
    renderAuthenticatedPanel()

    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument()

    expect(screen.getAllByRole('banner')).toHaveLength(1)
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getAllByRole('complementary', { name: 'Barra lateral' })).toHaveLength(1)
  })

  it('FR-SHELL-03: el breadcrumb y el menú de usuario muestran datos reales de la sesión', async () => {
    renderAuthenticatedPanel()

    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument()

    const breadcrumb = screen.getByRole('navigation', { name: 'Migas de pan' })
    expect(within(breadcrumb).getByText('Panel')).toHaveAttribute('aria-current', 'page')

    const userMenu = screen.getByRole('group', { name: 'Menú de usuario' })
    expect(within(userMenu).getByText('admin_test')).toBeInTheDocument()
    expect(within(userMenu).getByText('Administrador')).toBeInTheDocument()
  })

  it('FR-SHELL-06: por debajo de lg el menú móvil sustituye a la barra lateral', () => {
    renderShellContent()

    const sidebar = screen.getByRole('complementary', { name: 'Barra lateral' })
    const trigger = screen.getByRole('button', { name: 'Abrir menú' })

    expect(sidebar).toHaveClass('hidden', 'lg:flex')
    expect(trigger.parentElement).toHaveClass('lg:hidden')
  })

  it('FR-SHELL-06: abrir el menú móvil no desplaza ni desmonta el contenido', async () => {
    renderShellContent()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Abrir menú' }))

    expect(screen.getByRole('dialog', { name: 'Menú de navegación' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('Contenido de la página')
    expect(screen.getAllByRole('banner')).toHaveLength(1)
  })
})
