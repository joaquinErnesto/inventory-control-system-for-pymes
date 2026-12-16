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
import type { PaginationMeta } from '../../../shared/types/api'
import { authContextValue } from '../../../test/auth'
import type {
  LossCatalogItemDto,
  LossLogDto,
  LossUserCatalogDto,
} from '../types'
import { LossesPage } from './LossesPage'

const API = import.meta.env.VITE_API_BASE_URL

let lossRequests: URL[] = []
let userCatalogRequests = 0

function loss(overrides: Partial<LossLogDto> = {}): LossLogDto {
  return {
    id: 1,
    batch_id: 31,
    user_id: 1,
    quantity_lost: 5,
    reason: 'Expired',
    notes: 'Vencido en estante',
    logged_at: '2026-12-11T09:30:00',
    product_name: 'Leche entera 1L',
    batch_number: 'B-LEC-001',
    username: 'admin_test',
    ...overrides,
  }
}

function pagination(
  page: number,
  limit: number,
  totalItems = 42,
): PaginationMeta {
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

function lossesResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  lossRequests.push(url)

  const skip = Number(url.searchParams.get('skip') ?? '0')
  const limit = Number(url.searchParams.get('limit') ?? '20')
  const page = Math.floor(skip / limit) + 1

  return HttpResponse.json({
    success: true,
    data: [
      loss({ id: skip + 1 }),
      loss({
        id: skip + 2,
        batch_id: 32,
        user_id: 2,
        quantity_lost: 1,
        reason: 'Theft',
        product_name: 'Pan de molde',
        batch_number: null,
        username: null,
      }),
    ],
    pagination: pagination(page, limit),
  })
}

const products: LossCatalogItemDto[] = [
  { id: 11, name: 'Leche entera 1L' },
  { id: 12, name: 'Pan de molde' },
]

const users: LossUserCatalogDto[] = [{ id: 1, username: 'admin_test' }]

const server = setupServer(
  mswHttp.get(`${API}/losses/`, lossesResolver),
  mswHttp.get(`${API}/products/`, () =>
    HttpResponse.json(catalogResponse(products)),
  ),
  mswHttp.get(`${API}/users/`, () => {
    userCatalogRequests += 1

    return HttpResponse.json(catalogResponse(users))
  }),
)

function renderLossesPage(role: UserRole = 'admin') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authContextValue(role)}>
        <MemoryRouter>
          <LossesPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

function currentTable() {
  return screen.getByRole('table', { name: 'Pérdidas registradas' })
}

function summaryRegion() {
  return screen.getByRole('region', { name: 'Resumen de pérdidas' })
}

function summaryCard(label: string) {
  const value = within(summaryRegion()).getByText(label).closest('article')

  expect(value).not.toBeNull()

  return value as HTMLElement
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  lossRequests = []
  userCatalogRequests = 0
})
afterAll(() => server.close())

describe('LossesPage', () => {
  it('FR-LOSS-01: consulta GET /losses con paginación y orden del servidor', async () => {
    renderLossesPage()

    await within(currentTable()).findByText('B-LEC-001')
    await waitFor(() => expect(lossRequests).toHaveLength(1))

    const [request] = lossRequests

    expect(request.pathname.endsWith('/losses/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('logged_at')
    expect(request.searchParams.get('order')).toBe('desc')
    expect(request.searchParams.has('user_id')).toBe(false)
    expect([...request.searchParams.keys()].sort()).toEqual([
      'limit',
      'order',
      'skip',
      'sort',
    ])
  })

  it('FR-LOSS-01: pagina en el servidor y usa el total real', async () => {
    const user = userEvent.setup()
    renderLossesPage()

    await within(currentTable()).findByText('B-LEC-001')

    expect(screen.getByText('42 pérdidas registradas')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(lossRequests).toHaveLength(2))

    expect(lossRequests[1].searchParams.get('skip')).toBe('20')
  })

  it('FR-LOSS-01: ordena solo por los campos que soporta la API', async () => {
    const user = userEvent.setup()
    renderLossesPage()

    await within(currentTable()).findByText('B-LEC-001')

    for (const label of ['Fecha', 'Cantidad', 'Motivo']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }

    for (const label of ['Producto', 'Lote', 'Registrado por', 'Notas']) {
      expect(
        screen.queryByRole('button', { name: label }),
      ).not.toBeInTheDocument()
    }

    await user.click(screen.getByRole('button', { name: 'Motivo' }))
    await waitFor(() => expect(lossRequests).toHaveLength(2))

    expect(lossRequests[1].searchParams.get('sort')).toBe('reason')
    expect(lossRequests[1].searchParams.get('order')).toBe('asc')
    expect(lossRequests[1].searchParams.get('skip')).toBe('0')
  })

  it('FR-LOSS-06: usa producto, lote y usuario unidos por el backend', async () => {
    renderLossesPage('admin')

    const table = currentTable()

    expect(await within(table).findByText('Leche entera 1L')).toBeInTheDocument()
    expect(within(table).getByText('Pan de molde')).toBeInTheDocument()
    expect(within(table).getByText('B-LEC-001')).toBeInTheDocument()
    expect(within(table).getByText('Vencido')).toBeInTheDocument()
    expect(within(table).getByText('Robo')).toBeInTheDocument()
    expect(within(table).getByText('admin_test')).toBeInTheDocument()

    // The user catalog still feeds the admin B5 filter options.
    await waitFor(() => expect(userCatalogRequests).toBe(1))
  })

  it('FR-LOSS-06: muestra — cuando el backend no trae el nombre', async () => {
    renderLossesPage('admin')

    const table = currentTable()

    // Second loss has no batch number or user name in the DTO.
    expect(await within(table).findByText('Pan de molde')).toBeInTheDocument()
    expect(within(table).getAllByText('—').length).toBeGreaterThanOrEqual(1)
  })

  it('FR-LOSS-01: el empleado no carga usuarios y ve el aviso de alcance', async () => {
    renderLossesPage('employee')

    const table = currentTable()

    expect(await within(table).findByText('Leche entera 1L')).toBeInTheDocument()
    expect(
      screen.getByText('Solo se muestran las pérdidas que registraste.'),
    ).toBeInTheDocument()
    expect(userCatalogRequests).toBe(0)
  })

  it('FR-LOSS-06: envía los filtros B5 al servidor y reinicia la página', async () => {
    const user = userEvent.setup()

    renderLossesPage('admin')

    await within(currentTable()).findByText('B-LEC-001')

    await user.selectOptions(
      screen.getByLabelText('Producto'),
      await screen.findByRole('option', { name: 'Leche entera 1L' }),
    )
    await user.selectOptions(
      screen.getByLabelText('Motivo'),
      'Expired',
    )
    await user.selectOptions(
      screen.getByLabelText('Registrado por'),
      await screen.findByRole('option', { name: 'admin_test' }),
    )

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-11-01' },
    })
    fireEvent.change(screen.getByLabelText('Hasta'), {
      target: { value: '2026-11-30' },
    })

    await waitFor(() => {
      const params = lossRequests.at(-1)?.searchParams

      expect(params?.get('product_id')).toBe('11')
      expect(params?.get('reason')).toBe('Expired')
      expect(params?.get('user_id')).toBe('1')
      expect(params?.get('start_date')).toBe('2026-11-01T00:00:00')
      expect(params?.get('end_date')).toBe('2026-11-30T23:59:59')
      expect(params?.get('skip')).toBe('0')
    })

    await user.click(
      screen.getByRole('button', { name: 'Limpiar filtros' }),
    )

    await waitFor(() => {
      const params = lossRequests.at(-1)?.searchParams

      expect(params?.get('product_id')).toBeNull()
      expect(params?.get('reason')).toBeNull()
      expect(params?.get('user_id')).toBeNull()
      expect(params?.get('start_date')).toBeNull()
      expect(params?.get('end_date')).toBeNull()
    })
  })

  it('FR-LOSS-06: el empleado no ve el filtro de usuario (B5)', async () => {
    renderLossesPage('employee')

    await within(currentTable()).findByText('B-LEC-001')

    expect(screen.queryByLabelText('Registrado por')).not.toBeInTheDocument()
    expect(lossRequests.at(-1)?.searchParams.get('user_id')).toBeNull()
  })

  it('FR-LOSS-06: muestra un vacío filtrado honesto (B5)', async () => {
    server.use(
      mswHttp.get(`${API}/losses/`, ({ request }) => {
        lossRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(1, 20, 0),
        })
      }),
    )

    const user = userEvent.setup()

    renderLossesPage('admin')

    await screen.findByText('No hay pérdidas registradas.')

    await user.selectOptions(screen.getByLabelText('Motivo'), 'Damaged')

    expect(
      await screen.findByText('No hay pérdidas con estos filtros.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Ajusta el rango de fechas, el producto o el motivo, o limpia los filtros para ver todas las pérdidas permitidas.',
      ),
    ).toBeInTheDocument()
  })

  it('FR-LOSS-05: resume la página con unidades y motivos', async () => {
    renderLossesPage()

    const region = summaryRegion()

    expect(
      await within(region).findByText('Resumen de la página'),
    ).toBeInTheDocument()
    expect(
      await within(region).findByText('Registros en esta página'),
    ).toBeInTheDocument()

    expect(
      within(region).getByText('42 registros en total'),
    ).toBeInTheDocument()
    expect(summaryCard('Registros en esta página')).toHaveTextContent('2')
    expect(summaryCard('Unidades perdidas')).toHaveTextContent('6')
    expect(summaryCard('Registros totales')).toHaveTextContent('42')

    const reasons = within(region).getByRole('list', {
      name: 'Pérdidas por motivo en esta página',
    })

    expect(within(reasons).getAllByRole('listitem')).toHaveLength(4)
    expect(within(reasons).getByText('Vencido:')).toBeInTheDocument()
    expect(within(reasons).getByText('Dañado:')).toBeInTheDocument()
    expect(within(reasons).getByText('Robo:')).toBeInTheDocument()
    expect(within(reasons).getByText('Otro:')).toBeInTheDocument()

    expect(
      within(region).getByText(/Calculado sobre los registros cargados/),
    ).toBeInTheDocument()
  })

  it('FR-LOSS-01: muestra el vacío real y ofrece registrar la primera pérdida', async () => {
    server.use(
      mswHttp.get(`${API}/losses/`, ({ request }) => {
        lossRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(1, 20, 0),
        })
      }),
    )

    renderLossesPage()

    expect(
      await screen.findByText('No hay pérdidas registradas.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Registrar la primera pérdida' }),
    ).toHaveAttribute('href', '/losses/new')
  })

  it('FR-LOSS-01: muestra el error real y permite reintentar', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/losses/`, ({ request }) => {
        lossRequests.push(new URL(request.url))
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [loss()],
          pagination: pagination(1, 20, 1),
        })
      }),
    )

    renderLossesPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(
      await within(currentTable()).findByText('B-LEC-001'),
    ).toBeInTheDocument()
    expect(calls).toBe(2)
  })
})
