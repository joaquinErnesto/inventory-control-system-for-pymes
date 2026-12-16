import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { authContextValue } from '../../../test/auth'
import type {
  BatchCatalogDto,
  InventoryTransactionDto,
  ProductCatalogDto,
  UserCatalogDto,
} from '../types'
import { MovementsPage } from './MovementsPage'

const API = import.meta.env.VITE_API_BASE_URL

let movementRequests: URL[] = []
let summaryRequests: URL[] = []
let userCatalogRequests = 0
let productCatalogRequests = 0

function transaction(
  overrides: Partial<InventoryTransactionDto> = {},
): InventoryTransactionDto {
  return {
    id: 1,
    product_id: 11,
    batch_id: 4,
    user_id: 1,
    quantity_changed: -3,
    transaction_type: 'OUT',
    sale_id: 9,
    loss_id: null,
    notes: 'Despacho mostrador',
    performed_at: '2026-11-22T10:36:00',
    product_name: 'Leche entera 1L',
    batch_number: 'B-LEC-001',
    username: 'admin_test',
    ...overrides,
  }
}

function pagination(page: number, limit: number, totalItems = 45) {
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

const products: ProductCatalogDto[] = [
  { id: 11, name: 'Leche entera 1L' },
  { id: 12, name: 'Pan de molde' },
]

const batches: BatchCatalogDto[] = [
  { id: 4, batch_number: 'B-LEC-001' },
  { id: 5, batch_number: null },
]

const users: UserCatalogDto[] = [
  { id: 1, username: 'admin_test' },
  { id: 2, username: 'employee_test' },
]

const defaultSummary = {
  total_transactions: 92,
  incoming_transactions: 31,
  outgoing_transactions: 47,
  loss_transactions: 9,
  adjustment_transactions: 5,
}

function summaryResponse(data = defaultSummary) {
  return { success: true, data }
}

function summaryResolver({ request }: { request: Request }) {
  summaryRequests.push(new URL(request.url))

  return HttpResponse.json(summaryResponse())
}

function movementsResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  movementRequests.push(url)

  const skip = Number(url.searchParams.get('skip') ?? '0')
  const limit = Number(url.searchParams.get('limit') ?? '20')
  const page = Math.floor(skip / limit) + 1

  return HttpResponse.json({
    success: true,
    data: [transaction({ id: skip + 1 })],
    pagination: pagination(page, limit),
  })
}

const server = setupServer(
  mswHttp.get(
    `${API}/inventory-transactions/summary/overview`,
    summaryResolver,
  ),
  mswHttp.get(`${API}/inventory-transactions/`, movementsResolver),
  mswHttp.get(`${API}/products/`, () => {
    productCatalogRequests += 1

    return HttpResponse.json(catalogResponse(products))
  }),
  mswHttp.get(`${API}/batches/`, () =>
    HttpResponse.json(catalogResponse(batches)),
  ),
  mswHttp.get(`${API}/users/`, () => {
    userCatalogRequests += 1

    return HttpResponse.json(catalogResponse(users))
  }),
)

function renderMovementsPage(role: UserRole = 'admin') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authContextValue(role)}>
        <MemoryRouter>
          <MovementsPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

function currentTable() {
  return screen.getByRole('table', { name: 'Movimientos de inventario' })
}

function summaryRegion() {
  return screen.getByRole('region', { name: 'Resumen de movimientos' })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  movementRequests = []
  summaryRequests = []
  userCatalogRequests = 0
  productCatalogRequests = 0
})
afterAll(() => server.close())

describe('MovementsPage', () => {
  it('FR-MOV-01: consulta GET /inventory-transactions con paginación y orden', async () => {
    renderMovementsPage()

    expect(
      await within(currentTable()).findByText('Leche entera 1L'),
    ).toBeInTheDocument()
    await waitFor(() => expect(movementRequests).toHaveLength(1))

    const [request] = movementRequests

    expect(request.pathname.endsWith('/inventory-transactions/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('performed_at')
    expect(request.searchParams.get('order')).toBe('desc')
    expect([...request.searchParams.keys()].sort()).toEqual([
      'limit',
      'order',
      'skip',
      'sort',
    ])
  })

  it('FR-MOV-01: envía tipo, producto, lote y usuario como filtros del servidor', async () => {
    const user = userEvent.setup()
    renderMovementsPage()

    await within(currentTable()).findByText('B-LEC-001')

    await user.selectOptions(
      screen.getByLabelText('Producto'),
      await screen.findByRole('option', { name: 'Leche entera 1L' }),
    )
    await user.selectOptions(
      screen.getByLabelText('Lote'),
      await screen.findByRole('option', { name: 'B-LEC-001' }),
    )
    await user.selectOptions(
      screen.getByLabelText('Usuario'),
      await screen.findByRole('option', { name: 'admin_test' }),
    )
    await user.selectOptions(screen.getByLabelText('Tipo'), 'LOSS')

    await waitFor(() =>
      expect(
        movementRequests.at(-1)?.searchParams.get('transaction_type'),
      ).toBe('LOSS'),
    )

    const request = movementRequests.at(-1) as URL

    expect(request.searchParams.get('product_id')).toBe('11')
    expect(request.searchParams.get('batch_id')).toBe('4')
    expect(request.searchParams.get('user_id')).toBe('1')
    expect(request.searchParams.get('skip')).toBe('0')
  })

  it('FR-MOV-01: limpiar filtros vuelve a la consulta sin parámetros', async () => {
    const user = userEvent.setup()
    renderMovementsPage()

    await within(currentTable()).findByText('B-LEC-001')

    await user.selectOptions(screen.getByLabelText('Tipo'), 'IN')
    await waitFor(() =>
      expect(
        movementRequests.at(-1)?.searchParams.get('transaction_type'),
      ).toBe('IN'),
    )

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    await waitFor(() =>
      expect(
        movementRequests.at(-1)?.searchParams.get('transaction_type'),
      ).toBeNull(),
    )

    expect(screen.getByLabelText('Tipo')).toHaveValue('')
  })

  it('FR-MOV-01: usa pagination.total_items y pagina en el servidor', async () => {
    const user = userEvent.setup()
    renderMovementsPage()

    await within(currentTable()).findByText('B-LEC-001')

    expect(screen.getByText('45 movimientos registrados')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–20 de 45')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(movementRequests).toHaveLength(2))

    expect(movementRequests[1].searchParams.get('skip')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()
  })

  it('FR-MOV-01: solo ofrece orden en los campos soportados y vuelve a la página 1', async () => {
    const user = userEvent.setup()
    renderMovementsPage()

    await within(currentTable()).findByText('B-LEC-001')

    for (const label of ['Fecha y hora', 'Tipo', 'Cantidad']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }

    for (const label of ['Producto', 'Lote', 'Usuario', 'Notas']) {
      expect(
        screen.queryByRole('button', { name: label }),
      ).not.toBeInTheDocument()
    }

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(movementRequests).toHaveLength(2))

    await user.click(screen.getByRole('button', { name: 'Tipo' }))
    await waitFor(() => expect(movementRequests).toHaveLength(3))

    const request = movementRequests[2]

    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('sort')).toBe('transaction_type')
    expect(request.searchParams.get('order')).toBe('asc')
  })

  it('FR-MOV-02: envía fechas sin zona horaria y las muestra en es', async () => {
    renderMovementsPage()

    await within(currentTable()).findByText('B-LEC-001')

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-11-01' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2026-11-30' },
    })

    await waitFor(() =>
      expect(
        movementRequests.at(-1)?.searchParams.get('end_date'),
      ).toBe('2026-11-30T23:59:59'),
    )

    const request = movementRequests.at(-1) as URL

    expect(request.searchParams.get('start_date')).toBe(
      '2026-11-01T00:00:00',
    )
    expect(request.searchParams.get('start_date')).not.toContain('Z')
    expect(request.searchParams.get('end_date')).not.toContain('Z')
    expect(
      screen.getByText('Del 1 nov 2026 al 30 nov 2026'),
    ).toBeInTheDocument()
  })

  it('FR-MOV-01: muestra el vacío real cuando no hay movimientos', async () => {
    server.use(
      mswHttp.get(`${API}/inventory-transactions/`, ({ request }) => {
        movementRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(1, 20, 0),
        })
      }),
    )

    renderMovementsPage()

    expect(
      await screen.findByText('No hay movimientos registrados.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Cuando se registren entradas, salidas, pérdidas o ajustes aparecerán aquí.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Actualizar' }),
    ).toBeInTheDocument()
  })

  it('FR-MOV-01: muestra el error real y reintenta', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/inventory-transactions/`, ({ request }) => {
        movementRequests.push(new URL(request.url))
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [transaction()],
          pagination: pagination(1, 20, 1),
        })
      }),
    )

    renderMovementsPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(
      await within(currentTable()).findByText('Leche entera 1L'),
    ).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('FR-MOV-03: el admin ve los nombres unidos y los catálogos de filtros', async () => {
    renderMovementsPage('admin')

    const table = currentTable()

    expect(await within(table).findByText('Leche entera 1L')).toBeInTheDocument()
    expect(within(table).getByText('B-LEC-001')).toBeInTheDocument()
    expect(within(table).getByText('admin_test')).toBeInTheDocument()
    // The catalogs still feed the B5 filter selectors.
    await waitFor(() => expect(productCatalogRequests).toBe(1))
    await waitFor(() => expect(userCatalogRequests).toBe(1))
  })

  it('FR-MOV-03: el empleado ve el nombre unido y no carga usuarios', async () => {
    server.use(
      mswHttp.get(`${API}/inventory-transactions/`, ({ request }) => {
        movementRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [
            transaction({ user_id: 2, username: 'employee_test' }),
          ],
          pagination: pagination(1, 20, 1),
        })
      }),
    )

    renderMovementsPage('employee')

    const table = currentTable()

    expect(
      await within(table).findByText('employee_test'),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Usuario')).not.toBeInTheDocument()
    expect(userCatalogRequests).toBe(0)
  })

  it('FR-MOV-04: el resumen usa GET /inventory-transactions/summary/overview', async () => {
    renderMovementsPage('admin')

    const region = await screen.findByRole('region', {
      name: 'Resumen de movimientos',
    })

    expect(within(region).getByText('Resumen general')).toBeInTheDocument()
    expect(
      await within(region).findByText('92 movimientos en total'),
    ).toBeInTheDocument()
    expect(within(region).getByText('31')).toBeInTheDocument()
    expect(within(region).getByText('47')).toBeInTheDocument()
    expect(within(region).getByText('9')).toBeInTheDocument()
    expect(within(region).getByText('5')).toBeInTheDocument()
    expect(within(region).getByText('Entradas')).toBeInTheDocument()
    expect(within(region).getByText('Salidas')).toBeInTheDocument()
    expect(within(region).getByText('Pérdidas')).toBeInTheDocument()
    expect(within(region).getByText('Ajustes')).toBeInTheDocument()

    await waitFor(() => expect(summaryRequests).toHaveLength(1))
    expect(
      summaryRequests[0].pathname.endsWith(
        '/inventory-transactions/summary/overview',
      ),
    ).toBe(true)
    expect([...summaryRequests[0].searchParams.keys()]).toEqual([])
  })

  it('FR-MOV-04: el empleado ve solo sus totales', async () => {
    const ownSummary = {
      total_transactions: 6,
      incoming_transactions: 2,
      outgoing_transactions: 3,
      loss_transactions: 1,
      adjustment_transactions: 0,
    }

    server.use(
      mswHttp.get(
        `${API}/inventory-transactions/summary/overview`,
        ({ request }) => {
          summaryRequests.push(new URL(request.url))

          return HttpResponse.json(summaryResponse(ownSummary))
        },
      ),
    )

    renderMovementsPage('employee')

    const region = await screen.findByRole('region', {
      name: 'Resumen de movimientos',
    })

    expect(within(region).getByText('Tus totales')).toBeInTheDocument()
    expect(
      await within(region).findByText('6 movimientos en total'),
    ).toBeInTheDocument()
    expect(within(region).getByText('2')).toBeInTheDocument()
    expect(within(region).getByText('3')).toBeInTheDocument()
    expect(within(region).getByText('1')).toBeInTheDocument()
    expect(within(region).getByText('0')).toBeInTheDocument()
    expect(
      within(region).getByText(/Solo se cuentan tus movimientos/),
    ).toBeInTheDocument()

    await waitFor(() => expect(summaryRequests).toHaveLength(1))
    expect(summaryRequests[0].searchParams.get('user_id')).toBeNull()
  })

  it('FR-MOV-04: un fallo del resumen no tumba la tabla y permite reintentar', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(
        `${API}/inventory-transactions/summary/overview`,
        ({ request }) => {
          summaryRequests.push(new URL(request.url))
          calls += 1

          if (calls === 1) {
            return new HttpResponse(null, { status: 500 })
          }

          return HttpResponse.json(summaryResponse())
        },
      ),
    )

    renderMovementsPage()

    expect(
      await within(summaryRegion()).findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()
    expect(
      await within(currentTable()).findByText('B-LEC-001'),
    ).toBeInTheDocument()

    await user.click(
      within(summaryRegion()).getByRole('button', { name: 'Reintentar' }),
    )

    expect(
      await within(summaryRegion()).findByText('31'),
    ).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('FR-MOV-05: muestra el skeleton con aria-busy mientras carga', async () => {
    server.use(
      mswHttp.get(`${API}/inventory-transactions/`, async ({ request }) => {
        movementRequests.push(new URL(request.url))
        await delay(100)

        return HttpResponse.json({
          success: true,
          data: [transaction()],
          pagination: pagination(1, 20, 1),
        })
      }),
    )

    renderMovementsPage()

    const table = currentTable()

    expect(table).toHaveAttribute('aria-busy', 'true')
    expect(
      within(table).queryByText('Leche entera 1L'),
    ).not.toBeInTheDocument()

    expect(await within(table).findByText('B-LEC-001')).toBeInTheDocument()
    expect(table).toHaveAttribute('aria-busy', 'false')
  })

  it('FR-MOV-05: cumple el contrato de tabla con caption, aria-sort y contador', async () => {
    renderMovementsPage()

    await within(currentTable()).findByText('B-LEC-001')

    const performedAt = screen
      .getByRole('button', { name: 'Fecha y hora' })
      .closest('th')
    const quantity = screen
      .getByRole('button', { name: 'Cantidad' })
      .closest('th')

    expect(performedAt).toHaveAttribute('aria-sort', 'descending')
    expect(quantity).toHaveAttribute('aria-sort', 'none')
    expect(screen.getByText('45 movimientos registrados')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Paginación' })).toBeInTheDocument()
  })
})
