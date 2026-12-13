import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { EmployeeDashboardPage } from './EmployeeDashboardPage'

const API = import.meta.env.VITE_API_BASE_URL

const pagination = {
  page: 1,
  page_size: 8,
  total_items: 2,
  total_pages: 1,
  has_next: false,
  has_previous: false,
}

const paths: string[] = []

const server = setupServer(
  mswHttp.get(`${API}/inventory-transactions/today/activity`, ({ request }) => {
    paths.push(new URL(request.url).pathname)

    return HttpResponse.json({
      success: true,
      data: [
        {
          id: 9,
          product_id: 3,
          batch_id: 2,
          user_id: 2,
          quantity_changed: -2,
          transaction_type: 'OUT',
          sale_id: 21,
          loss_id: null,
          notes: null,
          performed_at: '2026-12-07T11:05:00',
        },
        {
          id: 8,
          product_id: 5,
          batch_id: 4,
          user_id: 2,
          quantity_changed: 6,
          transaction_type: 'IN',
          sale_id: null,
          loss_id: null,
          notes: null,
          performed_at: '2026-12-07T09:15:00',
        },
      ],
      pagination,
    })
  }),
  mswHttp.get(
    `${API}/inventory-transactions/summary/overview`,
    ({ request }) => {
      paths.push(new URL(request.url).pathname)

      return HttpResponse.json({
        success: true,
        data: {
          total_transactions: 18,
          incoming_transactions: 6,
          outgoing_transactions: 12,
          loss_transactions: 1,
          adjustment_transactions: 2,
        },
      })
    },
  ),
  mswHttp.get(`${API}/products/`, ({ request }) => {
    paths.push(new URL(request.url).pathname)

    return HttpResponse.json({
      success: true,
      data: [
        {
          id: 5,
          category_id: 1,
          name: 'Café molido',
          description: null,
          sku_or_barcode: null,
          unit_of_measure: 'Kilograms',
          base_price: '320.00',
          min_stock_threshold: 4,
          is_active: true,
          created_at: '2026-12-01T09:00:00',
        },
        {
          id: 6,
          category_id: 2,
          name: 'Leche entera',
          description: null,
          sku_or_barcode: null,
          unit_of_measure: 'Liters',
          base_price: '150.50',
          min_stock_threshold: 8,
          is_active: true,
          created_at: '2026-12-01T09:00:00',
        },
      ],
      pagination,
    })
  }),
)

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <EmployeeDashboardPage />
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  paths.length = 0
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('EmployeeDashboardPage', () => {
  it('FR-DASH-02: muestra el resumen de transacciones del empleado', async () => {
    renderDashboard()

    expect(screen.getByRole('heading', { name: 'Operación' })).toBeInTheDocument()
    expect(await screen.findByText('18')).toBeInTheDocument()
    expect(screen.getByText('6 entradas · 12 salidas')).toBeInTheDocument()
    expect(screen.getByText('1')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('FR-DASH-02: muestra solo la actividad de hoy del empleado', async () => {
    renderDashboard()

    expect(await screen.findByText('Producto #3')).toBeInTheDocument()
    expect(screen.getByText('Salida')).toBeInTheDocument()
    expect(screen.getByText('-2')).toBeInTheDocument()
    expect(screen.getByText('7 dic 2026, 11:05')).toBeInTheDocument()
    expect(screen.getByText('Producto #5')).toBeInTheDocument()
    expect(screen.getByText('Entrada')).toBeInTheDocument()
    expect(screen.getByText('+6')).toBeInTheDocument()
  })

  it('FR-DASH-02: muestra el catálogo rápido con unidad y precio', async () => {
    renderDashboard()

    expect(await screen.findByText('Café molido')).toBeInTheDocument()
    expect(screen.getByText('Kilogramos')).toBeInTheDocument()
    expect(screen.getByText(/320,00/)).toBeInTheDocument()
    expect(screen.getByText('Leche entera')).toBeInTheDocument()
    expect(screen.getByText('Litros')).toBeInTheDocument()
    expect(screen.getByText(/150,50/)).toBeInTheDocument()
  })

  it('FR-DASH-02: no solicita endpoints de reportes', async () => {
    renderDashboard()

    await screen.findByText('18')
    await screen.findByText('Café molido')

    expect(paths.sort()).toEqual(
      [
        '/api/v1/inventory-transactions/summary/overview',
        '/api/v1/inventory-transactions/today/activity',
        '/api/v1/products/',
      ].sort(),
    )
    expect(paths.some((path) => path.startsWith('/api/v1/reports'))).toBe(false)
  })

  it('FR-DASH-03: muestra — y vacíos cuando faltan datos', async () => {
    const emptyPagination = { ...pagination, total_items: 0, total_pages: 0 }

    server.use(
      mswHttp.get(`${API}/inventory-transactions/today/activity`, () =>
        HttpResponse.json({
          success: true,
          data: [],
          pagination: emptyPagination,
        }),
      ),
      mswHttp.get(`${API}/inventory-transactions/summary/overview`, () =>
        HttpResponse.json({
          success: true,
          data: {
            total_transactions: null,
            incoming_transactions: null,
            outgoing_transactions: null,
            loss_transactions: null,
            adjustment_transactions: null,
          },
        }),
      ),
      mswHttp.get(`${API}/products/`, () =>
        HttpResponse.json({
          success: true,
          data: [],
          pagination: emptyPagination,
        }),
      ),
    )

    renderDashboard()

    expect(
      await screen.findByText('Todavía no registraste movimientos hoy.'),
    ).toBeInTheDocument()
    expect(screen.getByText('No hay productos en el catálogo.')).toBeInTheDocument()
    expect(screen.getByText('— entradas · — salidas')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText('—')).toHaveLength(3))
  })

  it('FR-DASH-04: un fallo del resumen no oculta la actividad ni el catálogo', async () => {
    let summaryCalls = 0
    const user = userEvent.setup()

    server.use(
      mswHttp.get(`${API}/inventory-transactions/summary/overview`, () => {
        summaryCalls += 1

        if (summaryCalls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: {
            total_transactions: 18,
            incoming_transactions: 6,
            outgoing_transactions: 12,
            loss_transactions: 1,
            adjustment_transactions: 2,
          },
        })
      }),
    )

    renderDashboard()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ocurrió un error en el servidor. Inténtalo de nuevo.',
    )
    expect(await screen.findByText('Producto #3')).toBeInTheDocument()
    expect(await screen.findByText('Café molido')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('18')).toBeInTheDocument()
    expect(summaryCalls).toBe(2)
  })
})
