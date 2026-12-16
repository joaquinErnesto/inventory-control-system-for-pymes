import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { formatDateTime } from '../../../shared/lib/dates'
import type { LowStockItemDto } from '../types'
import { LowStockReportPage } from './LowStockReportPage'

const API = import.meta.env.VITE_API_BASE_URL

let reportRequests = 0

function item(overrides: Partial<LowStockItemDto> = {}): LowStockItemDto {
  return {
    product_id: 11,
    product_name: 'Leche entera 1L',
    current_stock: 2,
    min_threshold: 5,
    status: 'REORDER_NOW',
    category_name: 'Lácteos',
    last_entry_at: '2026-11-18T09:30:00',
    ...overrides,
  }
}

function response(data: LowStockItemDto[]) {
  return { success: true, data }
}

const server = setupServer(
  mswHttp.get(`${API}/reports/low-stock`, () => {
    reportRequests += 1

    return HttpResponse.json(
      response([
        item(),
        item({
          product_id: 12,
          product_name: 'Pan de molde',
          current_stock: 4,
          min_threshold: 4,
          status: 'AT_THRESHOLD',
        }),
      ]),
    )
  }),
)

function renderReport() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LowStockReportPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function currentTable() {
  return screen.getByRole('table', { name: 'Reporte de stock bajo' })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  reportRequests = 0
})
afterAll(() => server.close())

describe('LowStockReportPage', () => {
  it('FR-REP-02: usa GET /reports/low-stock y muestra el faltante real', async () => {
    renderReport()

    const table = currentTable()

    expect(await within(table).findByText('Leche entera 1L')).toBeInTheDocument()
    expect(within(table).getByText('Pan de molde')).toBeInTheDocument()
    expect(within(table).getByText('3')).toBeInTheDocument()
    expect(within(table).getByText('0')).toBeInTheDocument()
    expect(within(table).getByText('Reponer ya')).toBeInTheDocument()
    expect(within(table).getByText('En el mínimo')).toBeInTheDocument()

    expect(
      screen.getByText('2 productos en o por debajo del mínimo'),
    ).toBeInTheDocument()

    await waitFor(() => expect(reportRequests).toBe(1))
  })

  it('FR-REP-02: muestra la categoría y la última entrada reales', async () => {
    renderReport()

    const table = currentTable()

    await within(table).findByText('Leche entera 1L')

    expect(within(table).getAllByText('Lácteos')).toHaveLength(2)
    expect(
      within(table).getAllByText(formatDateTime('2026-11-18T09:30:00')),
    ).toHaveLength(2)
  })

  it('FR-REP-02: muestra el vacío real cuando ningún producto está bajo el mínimo', async () => {
    server.use(
      mswHttp.get(`${API}/reports/low-stock`, () => {
        reportRequests += 1

        return HttpResponse.json(response([]))
      }),
    )

    renderReport()

    expect(
      await screen.findByText('No hay productos bajo el mínimo.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Cuando el stock de un producto llegue a su mínimo aparecerá aquí.',
      ),
    ).toBeInTheDocument()
  })

  it('FR-REP-02: muestra el error y permite reintentar', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/reports/low-stock`, () => {
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json(response([item()]))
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
      await within(currentTable()).findByText('Leche entera 1L'),
    ).toBeInTheDocument()
  })

  it('FR-REP-05: un 403 real se muestra con su mensaje', async () => {
    server.use(
      mswHttp.get(
        `${API}/reports/low-stock`,
        () => new HttpResponse(null, { status: 403 }),
      ),
    )

    renderReport()

    expect(
      await screen.findByText('No tienes permisos para esta acción.'),
    ).toBeInTheDocument()
  })
})
