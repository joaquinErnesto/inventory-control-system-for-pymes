import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { authContextValue } from '../../../test/auth'
import { moneyText } from '../../../test/queries'
import type { PaginationMeta } from '../../../shared/types/api'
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
    customer_name: 'Cliente Mostrador',
    user_id: 1,
    employee_username: 'admin_test',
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

  it('FR-SALES-08: muestra cliente y cajero unidos y mantiene el catálogo de filtro', async () => {
    renderHistoryPage('admin')

    const table = currentTable()

    expect(await within(table).findByText('Cliente Mostrador')).toBeInTheDocument()
    expect(within(table).getByText('admin_test')).toBeInTheDocument()
    expect(within(table).getByText('Efectivo')).toBeInTheDocument()
    expect(within(table).getByText('Pagado')).toBeInTheDocument()
    expect(within(table).getByText(moneyText('500.00'))).toBeInTheDocument()

    await waitFor(() => expect(customerRequests).toBe(1))
    expect(userRequests).toBe(0)
  })

  it('FR-SALES-08: el empleado ve los nombres unidos sin cargar usuarios', async () => {
    renderHistoryPage('employee')

    const table = currentTable()

    expect(await within(table).findByText('Cliente Mostrador')).toBeInTheDocument()
    expect(within(table).getByText('admin_test')).toBeInTheDocument()
    expect(customerRequests).toBe(1)
    expect(userRequests).toBe(0)
  })

  it('FR-SALES-08: envía los filtros B5 al servidor y reinicia la página', async () => {
    const user = userEvent.setup()

    renderHistoryPage()

    await within(currentTable()).findByText('#45')

    await user.selectOptions(
      screen.getByLabelText('Cliente'),
      await screen.findByRole('option', { name: 'Cliente Mostrador' }),
    )
    await user.selectOptions(screen.getByLabelText('Método de pago'), 'Card')
    await user.selectOptions(screen.getByLabelText('Estado del pago'), 'Pending')

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-11-01' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2026-11-30' },
    })

    await waitFor(() => {
      const params = saleRequests.at(-1)?.searchParams

      expect(params?.get('customer_id')).toBe('7')
      expect(params?.get('payment_method')).toBe('Card')
      expect(params?.get('payment_status')).toBe('Pending')
      expect(params?.get('start_date')).toBe('2026-11-01T00:00:00')
      expect(params?.get('end_date')).toBe('2026-11-30T23:59:59')
      expect(params?.get('skip')).toBe('0')
    })

    await user.click(
      screen.getByRole('button', { name: 'Limpiar filtros' }),
    )

    await waitFor(() => {
      const params = saleRequests.at(-1)?.searchParams

      expect(params?.get('customer_id')).toBeNull()
      expect(params?.get('payment_method')).toBeNull()
      expect(params?.get('payment_status')).toBeNull()
      expect(params?.get('start_date')).toBeNull()
      expect(params?.get('end_date')).toBeNull()
    })
  })

  it('FR-SALES-08: muestra un vacío filtrado honesto (B5)', async () => {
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

    const user = userEvent.setup()

    renderHistoryPage()

    await screen.findByText('No hay ventas registradas.')

    await user.selectOptions(screen.getByLabelText('Método de pago'), 'Card')

    expect(
      await screen.findByText('No hay ventas con estos filtros.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Ajusta el rango de fechas, el cliente o el pago, o limpia los filtros para ver todas las ventas.',
      ),
    ).toBeInTheDocument()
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
