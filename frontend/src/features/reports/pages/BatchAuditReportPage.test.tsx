import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { BatchAuditReportDto } from '../types'
import { BatchAuditReportPage } from './BatchAuditReportPage'

const API = import.meta.env.VITE_API_BASE_URL

function report(
  overrides: Partial<BatchAuditReportDto> = {},
): BatchAuditReportDto {
  return {
    batch_id: 7,
    product_name: 'Leche entera 1L',
    batch_number: 'B-LEC-001',
    initial_quantity: 60,
    current_quantity: 44,
    audit_trail: [
      {
        performed_at: '2026-12-10T09:30:00',
        type: 'IN',
        quantity_change: 60,
        user_id: 1,
        sale_id: null,
        loss_id: null,
        notes: 'Recepción',
      },
      {
        performed_at: '2026-12-11T11:00:00',
        type: 'OUT',
        quantity_change: -10,
        user_id: 2,
        sale_id: 9,
        loss_id: null,
        notes: null,
      },
      {
        performed_at: '2026-12-12T08:00:00',
        type: 'LOSS',
        quantity_change: -6,
        user_id: 2,
        sale_id: null,
        loss_id: 4,
        notes: 'Envase roto',
      },
    ],
    ...overrides,
  }
}

const server = setupServer(
  mswHttp.get(`${API}/reports/batch-audit/7`, () =>
    HttpResponse.json({ success: true, data: report() }),
  ),
)

function renderReport(path = '/reports/batch-audit/7') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/reports/batch-audit/:id"
            element={<BatchAuditReportPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('BatchAuditReportPage', () => {
  it('FR-REP-07: muestra el resumen y el saldo corrido del lote', async () => {
    renderReport()

    const table = await screen.findByRole('table', {
      name: 'Auditoría del lote B-LEC-001',
    })

    expect(within(table).getByText('Recepción')).toBeInTheDocument()
    expect(within(table).getByText('Envase roto')).toBeInTheDocument()

    const rows = within(table).getAllByRole('row').slice(1)

    expect(within(rows[0]).getByText('60')).toBeInTheDocument()
    expect(within(rows[1]).getByText('50')).toBeInTheDocument()
    expect(within(rows[2]).getByText('44')).toBeInTheDocument()

    expect(screen.getByText('Leche entera 1L')).toBeInTheDocument()
    expect(screen.getByText('Movimientos')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('FR-REP-07: un lote sin movimientos muestra el vacío real', async () => {
    server.use(
      mswHttp.get(`${API}/reports/batch-audit/7`, () =>
        HttpResponse.json({
          success: true,
          data: report({ audit_trail: [] }),
        }),
      ),
    )

    renderReport()

    expect(
      await screen.findByText('Sin movimientos registrados para este lote.'),
    ).toBeInTheDocument()
  })

  it('FR-REP-07: muestra el error real del servidor con reintento', async () => {
    server.use(
      mswHttp.get(`${API}/reports/batch-audit/7`, () =>
        HttpResponse.json({ message: 'Not found' }, { status: 404 }),
      ),
    )

    renderReport()

    expect(await screen.findByText('El registro ya no existe.')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument()
  })

  it('FR-REP-07: rechaza un identificador de lote inválido', async () => {
    renderReport('/reports/batch-audit/abc')

    expect(
      await screen.findByText('El lote solicitado no existe.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Elegir un lote' }),
    ).toHaveAttribute('href', '/reports/batch-audit')
  })
})
