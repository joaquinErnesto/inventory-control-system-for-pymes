import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { formatMoney } from '../../../shared/lib/money'
import type { SaleReceiptDto } from '../types'
import { SaleReceiptPage } from './SaleReceiptPage'

const API = import.meta.env.VITE_API_BASE_URL

let receiptRequests: URL[] = []

function receipt(overrides: Partial<SaleReceiptDto> = {}): SaleReceiptDto {
  return {
    id: 45,
    sold_at: '2026-12-11T10:00:00',
    total_amount: '500.00',
    payment_method: 'Cash',
    payment_status: 'Paid',
    customer_id: 7,
    customer_name: 'Cliente Mostrador',
    user_id: 1,
    employee_username: 'admin_test',
    items: [
      {
        product_id: 11,
        product_name: 'Leche entera 1L',
        batch_id: 31,
        quantity_sold: 2,
        unit_price: '250.00',
        subtotal: '500.00',
      },
    ],
    ...overrides,
  }
}

function receiptResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  receiptRequests.push(url)

  return HttpResponse.json({ success: true, data: receipt() })
}

const server = setupServer(
  mswHttp.get(`${API}/sales/:saleId`, receiptResolver),
)

function renderReceiptPage(entry = '/sales/45/receipt') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/sales/:id/receipt" element={<SaleReceiptPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  receiptRequests = []
  vi.restoreAllMocks()
})
afterAll(() => server.close())

describe('SaleReceiptPage', () => {
  it('FR-SALES-06: usa GET /sales/{id} y muestra los datos reales', async () => {
    renderReceiptPage()

    const article = await screen.findByRole('article', {
      name: 'Recibo de venta #45',
    })

    expect(
      within(article).getByRole('heading', { name: 'Recibo de venta #45' }),
    ).toBeInTheDocument()
    expect(within(article).getByText('Cliente Mostrador')).toBeInTheDocument()
    expect(within(article).getByText('admin_test')).toBeInTheDocument()
    expect(within(article).getByText('Efectivo')).toBeInTheDocument()
    expect(within(article).getByText('Pagado')).toBeInTheDocument()

    expect(within(article).getByText('Leche entera 1L')).toBeInTheDocument()
    expect(within(article).getByText('Lote #31')).toBeInTheDocument()
    expect(within(article).getByText('2')).toBeInTheDocument()
    expect(
      within(article).getByText(formatMoney('250.00')),
    ).toBeInTheDocument()

    // Line subtotal, summary subtotal and total all come from the backend.
    expect(within(article).getAllByText(formatMoney('500.00'))).toHaveLength(3)

    await waitFor(() => expect(receiptRequests).toHaveLength(1))
    expect(receiptRequests[0].pathname.endsWith('/sales/45')).toBe(true)
  })

  it('FR-SALES-06: el botón de imprimir usa window.print()', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    const user = userEvent.setup()

    renderReceiptPage()

    await screen.findByRole('article', { name: 'Recibo de venta #45' })
    await user.click(screen.getByRole('button', { name: 'Imprimir recibo' }))

    expect(print).toHaveBeenCalledTimes(1)
  })

  it('FR-SALES-07: las acciones del recibo están ocultas al imprimir', async () => {
    renderReceiptPage()

    await screen.findByRole('article', { name: 'Recibo de venta #45' })

    const actions = screen.getByRole('link', { name: 'Nueva venta' })
      .parentElement

    expect(actions).toHaveClass('print:hidden')
  })

  it('FR-SALES-06: muestra que la venta no existe cuando la API responde 404', async () => {
    server.use(
      mswHttp.get(`${API}/sales/:saleId`, ({ request }) => {
        receiptRequests.push(new URL(request.url))

        return new HttpResponse(null, { status: 404 })
      }),
    )

    renderReceiptPage()

    expect(
      await screen.findByText('La venta no existe o fue eliminada.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Volver al historial' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Reintentar' }),
    ).not.toBeInTheDocument()
  })

  it('FR-SALES-06: muestra el error y permite reintentar', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/sales/:saleId`, ({ request }) => {
        receiptRequests.push(new URL(request.url))
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({ success: true, data: receipt() })
      }),
    )

    renderReceiptPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(
      await screen.findByRole('article', { name: 'Recibo de venta #45' }),
    ).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('FR-SALES-06: no consulta la API cuando el ID de la ruta no es válido', async () => {
    renderReceiptPage('/sales/abc/receipt')

    expect(
      screen.getByText('El recibo solicitado no existe.'),
    ).toBeInTheDocument()
    expect(receiptRequests).toHaveLength(0)
  })
})
