import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AdminDashboardPage } from './AdminDashboardPage'

const API = import.meta.env.VITE_API_BASE_URL

const pagination = {
  page: 1,
  page_size: 5,
  total_items: 1,
  total_pages: 1,
  has_next: false,
  has_previous: false,
}

const server = setupServer(
  mswHttp.get(`${API}/reports/low-stock`, () =>
    HttpResponse.json({
      success: true,
      data: [
        {
          product_id: 7,
          product_name: 'Café molido',
          current_stock: 1,
          min_threshold: 4,
          status: 'REORDER_NOW',
        },
      ],
    }),
  ),
  mswHttp.get(`${API}/reports/expiring-soon`, () =>
    HttpResponse.json({
      success: true,
      data: [
        {
          product_name: 'Café molido',
          batch_number: 'L-1',
          current_quantity: 3,
          expiration_date: '2026-12-05',
          days_remaining: 3,
        },
      ],
    }),
  ),
  mswHttp.get(`${API}/inventory-transactions/today/activity`, () =>
    HttpResponse.json({
      success: true,
      data: [
        {
          id: 9,
          product_id: 3,
          batch_id: 2,
          user_id: 1,
          quantity_changed: -2,
          transaction_type: 'OUT',
          sale_id: 21,
          loss_id: null,
          notes: null,
          performed_at: '2026-12-07T11:05:00',
        },
      ],
      pagination,
    }),
  ),
  mswHttp.get(`${API}/sales/`, () =>
    HttpResponse.json({
      success: true,
      data: [
        {
          id: 21,
          customer_id: 4,
          payment_method: 'Cash',
          payment_status: 'Paid',
          total_amount: '1500.00',
          sold_at: '2026-12-07T10:36:00',
        },
      ],
      pagination,
    }),
  ),
  mswHttp.get(`${API}/reports/sales-performance`, () =>
    HttpResponse.json({
      success: true,
      data: {
        start_date: '2026-12-07T00:00:00',
        end_date: '2026-12-07T23:59:59',
        customer_id: null,
        total_sales_count: 20,
        total_revenue: '12845.00',
        average_sale: '642.25',
        sales_records: [],
      },
    }),
  ),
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
      <AdminDashboardPage />
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('AdminDashboardPage', () => {
  it('FR-DASH-01: muestra los KPIs de ventas con datos reales', async () => {
    renderDashboard()

    expect(screen.getByRole('heading', { name: 'Panel' })).toBeInTheDocument()
    expect(await screen.findByText(/12\.845,00/)).toBeInTheDocument()
    expect(screen.getByText('20')).toBeInTheDocument()
    expect(screen.getByText(/642,25/)).toBeInTheDocument()
  })

  it('FR-DASH-01: muestra stock bajo con su faltante derivado', async () => {
    renderDashboard()

    expect(await screen.findByText('Actual 1 / mínimo 4')).toBeInTheDocument()
    expect(screen.getByText('Faltante: 3')).toBeInTheDocument()
    expect(screen.getByText('Reponer ya')).toBeInTheDocument()
  })

  it('FR-DASH-01: muestra los lotes próximos a vencer con su fecha', async () => {
    renderDashboard()

    expect(await screen.findByText('Lote L-1 · 3 unidades')).toBeInTheDocument()
    expect(screen.getByText('5 dic 2026')).toBeInTheDocument()
    expect(screen.getByText('3 días restantes')).toBeInTheDocument()
  })

  it('FR-DASH-01: muestra la actividad de hoy con tipo, cantidad y hora', async () => {
    renderDashboard()

    expect(await screen.findByText('Producto #3')).toBeInTheDocument()
    expect(screen.getByText('Salida')).toBeInTheDocument()
    expect(screen.getByText('-2')).toBeInTheDocument()
    expect(screen.getByText('7 dic 2026, 11:05')).toBeInTheDocument()
  })

  it('FR-DASH-01: muestra las ventas recientes con total y cliente', async () => {
    renderDashboard()

    expect(await screen.findByText('Venta #21')).toBeInTheDocument()
    expect(screen.getByText(/1500,00/)).toBeInTheDocument()
    expect(screen.getByText('7 dic 2026, 10:36 · Cliente #4')).toBeInTheDocument()
    expect(screen.getByText('Efectivo · Pagado')).toBeInTheDocument()
  })

  it('FR-DASH-03: muestra vacíos y — cuando el backend no trae datos', async () => {
    const emptyPagination = { ...pagination, total_items: 0, total_pages: 0 }

    server.use(
      mswHttp.get(`${API}/reports/low-stock`, () =>
        HttpResponse.json({ success: true, data: [] }),
      ),
      mswHttp.get(`${API}/reports/expiring-soon`, () =>
        HttpResponse.json({ success: true, data: [] }),
      ),
      mswHttp.get(`${API}/inventory-transactions/today/activity`, () =>
        HttpResponse.json({ success: true, data: [], pagination: emptyPagination }),
      ),
      mswHttp.get(`${API}/sales/`, () =>
        HttpResponse.json({ success: true, data: [], pagination: emptyPagination }),
      ),
      mswHttp.get(`${API}/reports/sales-performance`, () =>
        HttpResponse.json({
          success: true,
          data: {
            start_date: '2026-12-07T00:00:00',
            end_date: '2026-12-07T23:59:59',
            customer_id: null,
            total_sales_count: null,
            total_revenue: null,
            average_sale: null,
            sales_records: [],
          },
        }),
      ),
    )

    renderDashboard()

    expect(
      await screen.findByText('No hay productos con stock bajo.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('No hay lotes por vencer en los próximos 30 días.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Todavía no hay movimientos hoy.')).toBeInTheDocument()
    expect(screen.getByText('Todavía no hay ventas registradas.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByText('—')).toHaveLength(3))
  })

  it('FR-DASH-03: no rompe el panel cuando una fila llega incompleta', async () => {
    server.use(
      mswHttp.get(`${API}/reports/low-stock`, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              product_id: 11,
              product_name: 'Producto sin stock reportado',
              current_stock: null,
              min_threshold: null,
              status: 'REORDER_NOW',
            },
          ],
        }),
      ),
      mswHttp.get(`${API}/reports/expiring-soon`, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              product_name: 'Producto sin días',
              batch_number: null,
              current_quantity: null,
              expiration_date: '2026-12-05',
              days_remaining: null,
            },
          ],
        }),
      ),
      mswHttp.get(`${API}/inventory-transactions/today/activity`, () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              id: 12,
              product_id: 3,
              batch_id: 2,
              user_id: 1,
              quantity_changed: null,
              transaction_type: 'OUT',
              sale_id: null,
              loss_id: null,
              notes: null,
              performed_at: '2026-12-07T11:05:00',
            },
          ],
          pagination,
        }),
      ),
    )

    renderDashboard()

    expect(
      await screen.findByText('Producto sin stock reportado'),
    ).toBeInTheDocument()
    expect(screen.getByText('Producto sin días')).toBeInTheDocument()
    expect(screen.getByText('Actual — / mínimo —')).toBeInTheDocument()
    expect(screen.getByText('Faltante: —')).toBeInTheDocument()
    expect(screen.getByText('Lote — · —')).toBeInTheDocument()
    expect(screen.getByText('Producto #3')).toBeInTheDocument()
  })

  it('FR-DASH-04: un fallo en una tarjeta no tumba el resto del panel', async () => {
    let lowStockCalls = 0
    const user = userEvent.setup()

    server.use(
      mswHttp.get(`${API}/reports/low-stock`, () => {
        lowStockCalls += 1

        if (lowStockCalls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [
            {
              product_id: 7,
              product_name: 'Café molido',
              current_stock: 1,
              min_threshold: 4,
              status: 'REORDER_NOW',
            },
          ],
        })
      }),
    )

    renderDashboard()

    const lowStockCard = (await screen.findByText(
      'Atención requerida: stock bajo',
    )).closest('section')

    expect(lowStockCard).not.toBeNull()
    expect(
      await within(lowStockCard as HTMLElement).findByRole('alert'),
    ).toHaveTextContent('Ocurrió un error en el servidor. Inténtalo de nuevo.')

    expect(await screen.findByText(/12\.845,00/)).toBeInTheDocument()
    expect(await screen.findByText('Lote L-1 · 3 unidades')).toBeInTheDocument()
    expect(await screen.findByText('Producto #3')).toBeInTheDocument()
    expect(await screen.findByText('Venta #21')).toBeInTheDocument()

    await user.click(
      within(lowStockCard as HTMLElement).getByRole('button', { name: 'Reintentar' }),
    )

    expect(
      await within(lowStockCard as HTMLElement).findByText('Reponer ya'),
    ).toBeInTheDocument()
    expect(lowStockCalls).toBe(2)
  })
})
