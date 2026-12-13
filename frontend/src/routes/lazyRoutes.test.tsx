import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { appRouteChildren, appRoutes } from './AppRoutes'

function findRoute(routes: RouteObject[], path: string): RouteObject | undefined {
  for (const route of routes) {
    if (route.path === path) {
      return route
    }

    const match = route.children ? findRoute(route.children, path) : undefined

    if (match) {
      return match
    }
  }

  return undefined
}

function renderProductsRoute() {
  window.localStorage.setItem('baracoa.token', 'test-token')

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/products'] })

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

beforeEach(() => {
  window.localStorage.clear()
})

describe('lazy routes', () => {
  it('FR-SHELL-06: las páginas se declaran con import dinámico', () => {
    const lazyPaths = [
      '/login',
      '/panel',
      '/products',
      '/products/:id',
      '/products/new',
      '/products/:id/edit',
      '/pos',
      '/sales/:id/receipt',
      '*',
    ]

    for (const path of lazyPaths) {
      const route = findRoute(appRouteChildren, path)

      expect(route, `${path} debe existir`).toBeDefined()
      expect(route?.lazy, `${path} debe cargarse de forma diferida`).toBeTypeOf('function')
      expect(route?.element, `${path} no debe importarse de forma anticipada`).toBeUndefined()
    }
  })

  it('FR-SHELL-06: una ruta diferida se resuelve y renderiza al navegar', async () => {
    renderProductsRoute()

    expect(await screen.findByRole('heading', { name: 'Productos' })).toBeInTheDocument()
  })
})
