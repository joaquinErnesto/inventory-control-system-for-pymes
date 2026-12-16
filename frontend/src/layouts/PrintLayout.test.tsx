import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { appRoutes } from '../routes/AppRoutes'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { PrintLayout } from './PrintLayout'

const API = import.meta.env.VITE_API_BASE_URL

const server = setupServer(
  mswHttp.get(`${API}/sales/42`, () =>
    HttpResponse.json({
      success: true,
      data: {
        id: 42,
        sold_at: '2026-12-11T10:00:00',
        total_amount: '250.00',
        payment_method: 'Cash',
        payment_status: 'Paid',
        customer_id: null,
        customer_name: null,
        user_id: 2,
        employee_username: 'employee_test',
        items: [
          {
            product_id: 11,
            product_name: 'Leche entera 1L',
            batch_id: 31,
            quantity_sold: 1,
            unit_price: '250.00',
            subtotal: '250.00',
          },
        ],
      },
    }),
  ),
)

function renderPrintLayout() {
  const router = createMemoryRouter([
    {
      element: <PrintLayout />,
      children: [{ index: true, element: <p>Recibo</p> }],
    },
  ])

  render(<RouterProvider router={router} />)
}

function renderReceiptRoute() {
  window.localStorage.setItem('baracoa.token', 'test-token')

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(appRoutes, {
    initialEntries: ['/sales/42/receipt'],
  })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        loadSession={async () => ({
          id: 2,
          username: 'employee_test',
          role: 'employee',
        })}
      >
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())

describe('PrintLayout', () => {
  it('FR-SHELL-04: no monta navegación ni barra lateral', () => {
    renderPrintLayout()

    expect(screen.getByRole('main')).toHaveTextContent('Recibo')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  })

  it('FR-SHELL-04 + FR-SALES-07: el recibo se renderiza sin navegación', async () => {
    renderReceiptRoute()

    expect(
      await screen.findByRole('heading', { name: 'Recibo de venta #42' }),
    ).toBeInTheDocument()

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    // `FR-SALES-07`: a printed receipt keeps its own document header, which is
    // exposed as `banner`. The application shell must not add a second one.
    expect(screen.getAllByRole('banner')).toHaveLength(1)
    expect(screen.getByRole('banner')).toHaveTextContent('Recibo de venta #42')
  })
})
