import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { paths } from '../../../shared/constants/navigation'
import { formatDate, formatDateTime } from '../../../shared/lib/dates'
import { formatMoney } from '../../../shared/lib/money'
import { authContextValue } from '../../../test/auth'
import type {
  BatchAuditDto,
  InventoryBatchDto,
  NamedEntityDto,
} from '../types'
import { BatchDetailPage } from './BatchDetailPage'

const API = import.meta.env.VITE_API_BASE_URL

let auditRequests = 0

function batch(): InventoryBatchDto {
  return {
    id: 77,
    product_id: 11,
    supplier_id: 4,
    batch_number: 'B-LEC-002',
    initial_quantity: 60,
    current_quantity: 60,
    cost_price: '180.00',
    selling_price: '250.00',
    expiration_date: '2026-12-18',
    notes: 'Factura 0042',
    created_by_user_id: 1,
    received_date: '2026-12-10T09:30:00',
  }
}

const product: NamedEntityDto = { id: 11, name: 'Leche entera 1L' }
const supplier: NamedEntityDto = { id: 4, name: 'Distribuidora Oriente' }

const audit: BatchAuditDto = {
  batch_id: 77,
  product_name: product.name,
  batch_number: 'B-LEC-002',
  initial_quantity: 60,
  current_quantity: 60,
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
      type: 'ADJUSTMENT',
      quantity_change: 10,
      user_id: 1,
      sale_id: null,
      loss_id: null,
      notes: 'Ajuste de conteo',
    },
  ],
}

const server = setupServer(
  mswHttp.get(`${API}/batches/77`, () =>
    HttpResponse.json({
      success: true,
      message: 'Inventory batch retrieved successfully',
      data: batch(),
    }),
  ),
  mswHttp.get(`${API}/products/11`, () =>
    HttpResponse.json({ success: true, data: product }),
  ),
  mswHttp.get(`${API}/suppliers/4`, () =>
    HttpResponse.json({ success: true, data: supplier }),
  ),
  mswHttp.get(`${API}/reports/batch-audit/77`, () => {
    auditRequests += 1

    return HttpResponse.json({ success: true, data: audit })
  }),
)

function renderPage(role: UserRole = 'admin') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authContextValue(role)}>
        <MemoryRouter initialEntries={['/inventory/batches/77']}>
          <Routes>
            <Route path={paths.batchDetail} element={<BatchDetailPage />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

function moneyLabel(value: string): string {
  // Intl separates amount and currency with a non-breaking space, which the
  // Testing Library normalizer turns into a regular one.
  return formatMoney(value).replace(/\s/g, ' ')
}

function batchFact(label: string): string | null {
  const list = screen.getByText('Producto').closest('dl')

  if (!list) {
    return null
  }

  const term = within(list).getByText(label)
  const value = term.parentElement?.querySelector('dd')?.textContent ?? null

  return value === null ? null : value.replace(/\s/g, ' ')
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  auditRequests = 0
})
afterAll(() => server.close())

describe('BatchDetailPage', () => {
  it('FR-INV-05: el detalle muestra el lote recién recibido', async () => {
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Lote B-LEC-002' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(`Recibido el ${formatDateTime('2026-12-10T09:30:00')}.`),
    ).toBeInTheDocument()
    expect(batchFact('Vence')).toBe(formatDate('2026-12-18'))
    expect(batchFact('Cantidad inicial')).toBe('60')
    expect(batchFact('Disponible')).toBe('60')
    expect(batchFact('Costo unitario')).toBe(moneyLabel('180.00'))
    expect(batchFact('Precio de venta')).toBe(moneyLabel('250.00'))
    expect(batchFact('Notas')).toBe('Factura 0042')
  })

  it('FR-INV-06: muestra producto, proveedor y la auditoría del lote', async () => {
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Lote B-LEC-002' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Leche entera 1L')).toBeInTheDocument()
    expect(screen.getByText('Distribuidora Oriente')).toBeInTheDocument()

    const table = await screen.findByRole('table', {
      name: 'Auditoría del lote B-LEC-002',
    })

    expect(within(table).getByText('Entrada')).toBeInTheDocument()
    expect(within(table).getByText('Salida')).toBeInTheDocument()
    expect(within(table).getByText('+60')).toBeInTheDocument()
    expect(within(table).getByText('-10')).toBeInTheDocument()
    expect(within(table).getByText('Recepción')).toBeInTheDocument()
    expect(auditRequests).toBe(1)
  })

  it('FR-INV-07: muestra el saldo corrido calculado desde la cantidad inicial', async () => {
    renderPage()

    const table = await screen.findByRole('table', {
      name: 'Auditoría del lote B-LEC-002',
    })

    expect(
      within(table).getByRole('columnheader', { name: 'Saldo' }),
    ).toBeInTheDocument()
    expect(within(table).getAllByText('60')).toHaveLength(2)
    expect(within(table).getByText('50')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Saldo corrido calculado desde la cantidad inicial del lote.',
      ),
    ).toBeInTheDocument()
  })

  it('FR-INV-06: no ofrece re-auditar ni desactivar el lote', async () => {
    renderPage()

    await screen.findByRole('table', {
      name: 'Auditoría del lote B-LEC-002',
    })

    expect(
      screen.queryByRole('button', { name: /re-?auditar/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /desactivar/i }),
    ).not.toBeInTheDocument()
  })

  it('FR-INV-06: el empleado ve producto y proveedor pero no consulta la auditoría', async () => {
    renderPage('employee')

    expect(
      await screen.findByRole('heading', { name: 'Lote B-LEC-002' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Leche entera 1L')).toBeInTheDocument()
    expect(screen.getByText('Distribuidora Oriente')).toBeInTheDocument()
    expect(
      screen.getByText('La auditoría está disponible solo para administradores.'),
    ).toBeInTheDocument()
    expect(auditRequests).toBe(0)
  })

  it('FR-INV-06: muestra el 403 real de la auditoría', async () => {
    server.use(
      mswHttp.get(`${API}/reports/batch-audit/77`, () =>
        HttpResponse.json(
          { detail: 'Only administrators can access reports.' },
          { status: 403 },
        ),
      ),
    )

    renderPage()

    expect(
      await screen.findByText('No tienes permisos para esta acción.'),
    ).toBeInTheDocument()
  })

  it('FR-INV-05: muestra el error real cuando el lote ya no existe', async () => {
    server.use(
      mswHttp.get(`${API}/batches/77`, () =>
        HttpResponse.json(
          { detail: 'Inventory batch not found.' },
          { status: 404 },
        ),
      ),
    )

    renderPage()

    expect(
      await screen.findByText('El registro ya no existe.'),
    ).toBeInTheDocument()
  })
})
