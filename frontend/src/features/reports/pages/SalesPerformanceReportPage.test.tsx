import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import type { ReactNode } from 'react'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { formatDate } from '../../../shared/lib/dates'
import { formatMoney } from '../../../shared/lib/money'
import type { SalesPerformanceDto, SalesRecordDto } from '../types'
import { SalesPerformanceReportPage } from './SalesPerformanceReportPage'

// `FR-REP-06`: the chart is exercised visually/manually; the tests cover the
// data, the states and the accessible daily table.
vi.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: ReactNode }) => (
    <div data-testid="daily-chart">{children}</div>
  ),
  BarChart: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Bar: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
}))

const API = import.meta.env.VITE_API_BASE_URL

let performanceRequests: URL[] = []

function record(overrides: Partial<SalesRecordDto> = {}): SalesRecordDto {
  return {
    id: 45,
    customer_id: null,
    user_id: 1,
    payment_method: 'Cash',
    payment_status: 'Paid',
    total_amount: '500.00',
    sold_at: '2026-12-11T10:00:00',
    ...overrides,
  }
}

const PERFORMANCE: SalesPerformanceDto = {
  start_date: '2026-12-01T00:00:00',
  end_date: '2026-12-11T23:59:59',
  customer_id: null,
  total_sales_count: 3,
  total_revenue: '620.19',
  average_sale: '206.73',
  sales_records: [
    record(),
    record({ id: 46, total_amount: '0.19', sold_at: '2026-12-10T09:00:00' }),
    record({ id: 47, total_amount: '120.00', sold_at: '2026-12-11T18:00:00' }),
  ],
}

const server = setupServer(
  mswHttp.get(`${API}/reports/sales-performance`, ({ request }) => {
    performanceRequests.push(new URL(request.url))

    return HttpResponse.json({ success: true, data: PERFORMANCE })
  }),
)

function renderReport() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <SalesPerformanceReportPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function recordsTable() {
  return screen.getByRole('table', { name: 'Ventas del período' })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  performanceRequests = []
})
afterAll(() => server.close())

describe('SalesPerformanceReportPage', () => {
  it('FR-REP-04: consulta el período por defecto con ambas fechas', async () => {
    renderReport()

    await screen.findByRole('region', { name: 'Indicadores del período' })
    await waitFor(() => expect(performanceRequests).toHaveLength(1))

    const [request] = performanceRequests

    expect(request.searchParams.get('start_date')).toMatch(/T00:00:00$/)
    expect(request.searchParams.get('end_date')).toMatch(/T23:59:59$/)
    expect(request.searchParams.get('start_date')).not.toContain('Z')
    expect(request.searchParams.has('customer_id')).toBe(false)
  })

  it('FR-REP-04: envía el rango elegido sin zona horaria', async () => {
    const user = userEvent.setup()
    renderReport()

    await screen.findByRole('region', { name: 'Indicadores del período' })

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-11-01' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2026-11-30' },
    })

    await user.click(screen.getByRole('button', { name: 'Consultar' }))
    await waitFor(() => expect(performanceRequests).toHaveLength(2))

    const request = performanceRequests[1]

    expect(request.searchParams.get('start_date')).toBe('2026-11-01T00:00:00')
    expect(request.searchParams.get('end_date')).toBe('2026-11-30T23:59:59')
  })

  it('FR-REP-04: muestra los KPIs que devuelve el backend', async () => {
    renderReport()

    const region = await screen.findByRole('region', {
      name: 'Indicadores del período',
    })

    expect(within(region).getByText('Ventas')).toBeInTheDocument()
    expect(within(region).getByText('Ingresos')).toBeInTheDocument()
    expect(within(region).getByText('Ticket promedio')).toBeInTheDocument()

    expect(within(region).getByText('3')).toBeInTheDocument()
    expect(within(region).getByText(formatMoney('620.19'))).toBeInTheDocument()
    expect(within(region).getByText(formatMoney('206.73'))).toBeInTheDocument()
  })

  it('FR-REP-04: agrupa la serie diaria en el cliente y la declara derivada', async () => {
    renderReport()

    const table = await screen.findByRole('table', {
      name: 'Serie diaria de ventas',
    })

    const rows = within(table).getAllByRole('row')

    // Header + 2 days.
    expect(rows).toHaveLength(3)
    expect(within(table).getByText(formatDate('2026-12-10'))).toBeInTheDocument()
    expect(within(table).getByText(formatMoney('0.19'))).toBeInTheDocument()
    expect(within(table).getByText(formatDate('2026-12-11'))).toBeInTheDocument()
    expect(within(table).getByText(formatMoney('620.00'))).toBeInTheDocument()

    expect(
      screen.getByText(/Calculada en el cliente a partir de las ventas del período/),
    ).toBeInTheDocument()
  })

  it('FR-REP-04: la tabla de ventas usa los registros devueltos', async () => {
    renderReport()

    const table = recordsTable()

    expect(await within(table).findByText('#45')).toBeInTheDocument()
    expect(within(table).getByText('#46')).toBeInTheDocument()
    expect(within(table).getByText(formatMoney('500.00'))).toBeInTheDocument()
  })

  it('FR-REP-06: sin ventas muestra el vacío del gráfico y de la tabla', async () => {
    server.use(
      mswHttp.get(`${API}/reports/sales-performance`, ({ request }) => {
        performanceRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: {
            ...PERFORMANCE,
            total_sales_count: 0,
            total_revenue: '0',
            average_sale: '0',
            sales_records: [],
          },
        })
      }),
    )

    renderReport()

    expect(
      await screen.findByText('No hay ventas en el período seleccionado.'),
    ).toBeInTheDocument()
    expect(screen.getByText('No hay ventas en el período.')).toBeInTheDocument()
    expect(screen.queryByTestId('daily-chart')).not.toBeInTheDocument()
  })

  it('FR-REP-06: un error del reporte se muestra y permite reintentar', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/reports/sales-performance`, ({ request }) => {
        performanceRequests.push(new URL(request.url))
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({ success: true, data: PERFORMANCE })
      }),
    )

    renderReport()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(
      await screen.findByRole('region', { name: 'Indicadores del período' }),
    ).toBeInTheDocument()
  })

  it('FR-REP-04: exige la fecha inicial antes de consultar', async () => {
    const user = userEvent.setup()
    renderReport()

    await screen.findByRole('region', { name: 'Indicadores del período' })

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '' },
    })

    await user.click(screen.getByRole('button', { name: 'Consultar' }))

    expect(
      await screen.findByText('Selecciona la fecha inicial.'),
    ).toBeInTheDocument()
    expect(performanceRequests).toHaveLength(1)
  })
})
