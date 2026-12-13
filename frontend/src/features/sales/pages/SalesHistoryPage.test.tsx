import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { formatMoney } from '../../../shared/lib/money'
import type { PaginationMeta } from '../../../shared/types/api'
import { authContextValue } from '../../../test/auth'
import type { SaleListDto } from '../types'
import { SalesHistoryPage } from './SalesHistoryPage'

const API = import.meta.env.VITE_API_BASE_URL

let saleRequests: URL[] = []
let customerRequests = 0
let userRequests = 0

function sale(overrides: Partial<SaleListDto> = {}): SaleListDto {
  return {
    id: 45,
    customer_id: 7,
    user_id: 1,
    payment_method: 'Cash',
    payment_status: 'Paid',
    total_amount: '500.00',
    sold_at: '2026-12-11T10:00:00',
    ...overrides,
  }
}

function pagination(page: number, limit: number, totalItems = 45): PaginationMeta {
  const totalPages = Math.ceil(totalItems / limit)

  return {
    page,
    page_size: limit,
    total_items: totalItems,
    total_pages: totalPages,
    has_next: page < totalPages,
    has_previous: page > 1,
  }
}

function catalogResponse<T>(data: T[]) {
  return {
    success: true,
    data,
    pagination: {
      page: 1,
      page_size: 100,
      total_items: data.length,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    },
  }
}

function salesResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  saleRequests.push(url)

  const skip = Number(url.searchParams.get('skip') ?? '0')
  const limit = Number(url.searchParams.get('limit') ?? '20')
  const page = Math.floor(skip / limit) + 1

  return HttpResponse.json({
    success: true,
    data: [sale({ id: skip + 45 })],
    pagination: pagination(page, limit),
  })
}

const server = setupServer(
  mswHttp.get(`${API}/sales/`, salesResolver),
  mswHttp.get(`${API}/customers/`, () => {
    customerRequests += 1

    return HttpResponse.json(
      catalogResponse([{ id: 7, name: 'Cliente Mostrador' }]),
    )
  }),
  mswHttp.get(`${API}/users/`, () => {
    userRequests += 1

    return HttpResponse.json(
      catalogResponse([{ id: 1, username: 'admin_test' }]),
    )
  }),
)

function renderHistoryPage(role: UserRole = 'admin') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authContextValue(role)}>
        <MemoryRouter>
          <SalesHistoryPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

function currentTable() {
  return screen.getByRole('table', { name: 'Historial de ventas' })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  saleRequests = []
  customerRequests = 0
  userRequests = 0
})
afterAll(() => server.close())

describe('SalesHistoryPage', () => {
  it('FR-SALES-08: consulta GET /sales con paginación y orden del servidor', async () => {
    renderHistoryPage()

    await within(currentTable()).findByText('#45')
    await waitFor(() => expect(saleRequests).toHaveLength(1))

    const [request] = saleRequests

    expect(request.pathname.endsWith('/sales/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('sold_at')
    expect(request.searchParams.get('order')).toBe('desc')
    expect([...request.searchParams.keys()].sort()).toEqual([
      'limit',
      'order',
      'skip',
      'sort',
    ])
  })

  it('FR-SALES-08: usa pagination.total_items y pagina en el servidor', async () => {
    const user = userEvent.setup()
    renderHistoryPage()

    await within(currentTable()).findByText('#45')

    expect(screen.getByText('45 ventas registradas')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–20 de 45')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(saleRequests).toHaveLength(2))

    expect(saleRequests[1].searchParams.get('skip')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()
  })

  it('FR-SALES-08: ordena solo por los campos que soporta la API', async () => {
    const user = userEvent.setup()
    renderHistoryPage()

    await within(currentTable()).findByText('#45')

    for (const label of ['Fecha', 'Total']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }

    for (const label of ['Folio', 'Cliente', 'Cajero', 'Método', 'Estado']) {
      expect(
        screen.queryByRole('button', { name: label }),
      ).not.toBeInTheDocument()
    }

    await user.click(screen.getByRole('button', { name: 'Total' }))
    await waitFor(() => expect(saleRequests).toHaveLength(2))

    expect(saleRequests[1].searchParams.get('sort')).toBe('total_amount')
    expect(saleRequests[1].searchParams.get('order')).toBe('asc')
    expect(saleRequests[1].searchParams.get('skip')).toBe('0')
  })

  it('FR-SALES-08: resuelve cliente y cajero con los catálogos', async () => {
    renderHistoryPage('admin')

    const table = currentTable()

    expect(await within(table).findByText('Cliente Mostrador')).toBeInTheDocument()
    expect(within(table).getByText('admin_test')).toBeInTheDocument()
    expect(within(table).getByText('Efectivo')).toBeInTheDocument()
    expect(within(table).getByText('Pagado')).toBeInTheDocument()
    expect(within(table).getByText(formatMoney('500.00'))).toBeInTheDocument()

    await waitFor(() => expect(customerRequests).toBe(1))
    await waitFor(() => expect(userRequests).toBe(1))
  })

  it('FR-SALES-08: el empleado no carga usuarios y ve el ID del cajero', async () => {
    renderHistoryPage('employee')

    const table = currentTable()

    expect(await within(table).findByText('Cliente Mostrador')).toBeInTheDocument()
    expect(within(table).getByText('#1')).toBeInTheDocument()
    expect(customerRequests).toBe(1)
    expect(userRequests).toBe(0)
  })

  it('FR-SALES-08: los filtros sin soporte están deshabilitados y lo explican (B5)', async () => {
    renderHistoryPage()

    await within(currentTable()).findByText('#45')

    expect(screen.getByLabelText('Desde')).toBeDisabled()
    expect(screen.getByLabelText('Hasta')).toBeDisabled()
    expect(screen.getByLabelText('Cliente')).toBeDisabled()
    expect(screen.getByLabelText('Método de pago')).toBeDisabled()
    expect(screen.getByLabelText('Estado del pago')).toBeDisabled()

    expect(
      screen.getByText(/Disponibles cuando la API de ventas acepte filtros/),
    ).toBeInTheDocument()

    // No filter parameter is ever sent because no control can change it.
    expect(saleRequests).toHaveLength(1)
  })

  it('FR-SALES-08: el folio enlaza al recibo de la venta', async () => {
    renderHistoryPage()

    const link = await screen.findByRole('link', {
      name: 'Ver recibo de la venta #45',
    })

    expect(link).toHaveAttribute('href', '/sales/45/receipt')
  })

  it('FR-SALES-08: muestra el vacío real cuando no hay ventas', async () => {
    server.use(
      mswHttp.get(`${API}/sales/`, ({ request }) => {
        saleRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(1, 20, 0),
        })
      }),
    )

    renderHistoryPage()

    expect(
      await screen.findByText('No hay ventas registradas.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Cuando se registre una venta aparecerá aquí con su recibo.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Ir al punto de venta' }),
    ).toBeInTheDocument()
  })

  it('FR-SALES-08: muestra el error real y permite reintentar', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/sales/`, ({ request }) => {
        saleRequests.push(new URL(request.url))
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [sale()],
          pagination: pagination(1, 20, 1),
        })
      }),
    )

    renderHistoryPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await within(currentTable()).findByText('#45')).toBeInTheDocument()
    expect(calls).toBe(2)
  })
})
