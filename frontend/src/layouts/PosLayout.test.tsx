import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { appRoutes } from '../routes/AppRoutes'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { PosLayout } from './PosLayout'

function renderPosLayout() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter([
    {
      element: <PosLayout />,
      children: [{ index: true, element: <p>Catálogo</p> }],
    },
  ])

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

function renderPosRoute() {
  window.localStorage.setItem('baracoa.token', 'test-token')

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/pos'] })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        loadSession={async () => ({ id: 2, username: 'employee_test', role: 'employee' })}
      >
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('PosLayout', () => {
  it('FR-SHELL-04: usa dos columnas y no monta la barra lateral del shell', () => {
    renderPosLayout()

    const main = screen.getByRole('main')
    const cart = screen.getByRole('complementary', { name: 'Venta actual' })
    const columns = main.parentElement

    expect(columns).toHaveClass('grid')
    expect(columns).toHaveClass('lg:grid-cols-[minmax(0,1fr)_420px]')
    expect(columns).toContainElement(cart)
    expect(main).toHaveTextContent('Catálogo')
    expect(screen.queryByRole('complementary', { name: 'Barra lateral' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Navegación principal' }),
    ).not.toBeInTheDocument()
  })

  it('FR-SHELL-04: /pos se renderiza fuera del AppLayout', async () => {
    renderPosRoute()

    expect(await screen.findByRole('heading', { name: 'Punto de venta' })).toBeInTheDocument()

    expect(screen.queryByRole('complementary', { name: 'Barra lateral' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('navigation', { name: 'Navegación principal' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Venta actual' })).toBeInTheDocument()
  })
})
