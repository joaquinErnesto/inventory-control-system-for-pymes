import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { formatDate } from '../../../shared/lib/dates'
import { moneyText } from '../../../test/queries'
import type { ExpiringBatchDto } from '../types'
import { ExpiringReportPage } from './ExpiringReportPage'

const API = import.meta.env.VITE_API_BASE_URL

let expiringRequests: URL[] = []

function batch(overrides: Partial<ExpiringBatchDto> = {}): ExpiringBatchDto {
  return {
    batch_id: 31,
    product_id: 11,
    product_name: 'Leche entera 1L',
    batch_number: 'B-LEC-001',
    supplier: 'Distribuidora Oriente',
    current_quantity: 4,
    cost_price: '180.00',
    selling_price: '250.00',
    expiration_date: '2026-12-14',
    days_remaining: 3,
    ...overrides,
  }
}

const server = setupServer(
  mswHttp.get(`${API}/reports/expiring-soon`, ({ request }) => {
    expiringRequests.push(new URL(request.url))

    return HttpResponse.json({ success: true, data: [batch()] })
  }),
)

function renderReport() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ExpiringReportPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function currentTable() {
  return screen.getByRole('table', { name: 'Reporte de próximos a vencer' })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  expiringRequests = []
})
afterAll(() => server.close())

describe('ExpiringReportPage', () => {
  it('FR-REP-03: consulta el plazo por defecto de 30 días', async () => {
    renderReport()

    expect(
      await within(currentTable()).findByText('B-LEC-001'),
    ).toBeInTheDocument()

    await waitFor(() => expect(expiringRequests).toHaveLength(1))
    expect(expiringRequests[0].searchParams.get('days')).toBe('30')
  })

  it('FR-REP-03: muestra cantidad, vencimiento y días restantes', async () => {
    renderReport()

    const table = currentTable()

    expect(
      await within(table).findByText('Leche entera 1L'),
    ).toBeInTheDocument()
    expect(within(table).getByText('4 unidades')).toBeInTheDocument()
    expect(
      within(table).getByText(formatDate('2026-12-14')),
    ).toBeInTheDocument()
    expect(within(table).getByText('3 días restantes')).toBeInTheDocument()

    expect(screen.getByText(/próximos 30 días/)).toBeInTheDocument()
  })

  it('FR-REP-03: aplica un plazo nuevo contra el servidor', async () => {
    const user = userEvent.setup()
    renderReport()

    await within(currentTable()).findByText('B-LEC-001')

    const days = screen.getByLabelText('Días')

    await user.clear(days)
    await user.type(days, '7')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))

    await waitFor(() => expect(expiringRequests).toHaveLength(2))
    expect(expiringRequests[1].searchParams.get('days')).toBe('7')
    expect(screen.getByText(/próximos 7 días/)).toBeInTheDocument()
  })

  it('FR-REP-03: rechaza un plazo fuera de 1–365 sin consultar', async () => {
    const user = userEvent.setup()
    renderReport()

    await within(currentTable()).findByText('B-LEC-001')

    const days = screen.getByLabelText('Días')

    await user.clear(days)
    await user.type(days, '0')
    await user.click(screen.getByRole('button', { name: 'Aplicar' }))

    expect(
      await screen.findByText('Los días deben estar entre 1 y 365.'),
    ).toBeInTheDocument()
    expect(expiringRequests).toHaveLength(1)
  })

  it('FR-REP-03: muestra proveedor, precios y enlaces al lote y a registrar pérdida', async () => {
    renderReport()

    const table = currentTable()

    await within(table).findByText('B-LEC-001')

    expect(
      within(table).getByText('Distribuidora Oriente'),
    ).toBeInTheDocument()
    expect(
      within(table).getByText(moneyText('180.00')),
    ).toBeInTheDocument()
    expect(
      within(table).getByText(moneyText('250.00')),
    ).toBeInTheDocument()

    const batchLink = within(table).getByRole('link', {
      name: 'Ver lote B-LEC-001',
    })
    const lossLink = within(table).getByRole('link', {
      name: 'Registrar pérdida del lote B-LEC-001',
    })

    expect(batchLink).toHaveAttribute('href', '/inventory/batches/31')
    expect(lossLink).toHaveAttribute(
      'href',
      '/losses/new?batch_id=31&product_id=11&product_name=Leche+entera+1L',
    )
    expect(
      screen.queryByText(/no incluye el identificador del lote/),
    ).not.toBeInTheDocument()
  })

  it('FR-REP-03: muestra — cuando falta el proveedor', async () => {
    server.use(
      mswHttp.get(`${API}/reports/expiring-soon`, ({ request }) => {
        expiringRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [batch({ supplier: null })],
        })
      }),
    )

    renderReport()

    const table = currentTable()

    await within(table).findByText('B-LEC-001')
    expect(within(table).getByText('—')).toBeInTheDocument()
  })

  it('FR-REP-03: muestra el vacío real del plazo elegido', async () => {
    server.use(
      mswHttp.get(`${API}/reports/expiring-soon`, ({ request }) => {
        expiringRequests.push(new URL(request.url))

        return HttpResponse.json({ success: true, data: [] })
      }),
    )

    renderReport()

    expect(
      await screen.findByText('No hay lotes próximos a vencer en ese plazo.'),
    ).toBeInTheDocument()
  })
})
