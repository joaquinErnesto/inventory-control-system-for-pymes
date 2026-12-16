import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { formatDateTime } from '../../../shared/lib/dates'
import { authContextValue } from '../../../test/auth'
import type { CustomerDto, CustomerPayload } from '../types'
import { CustomersPage } from './CustomersPage'

const API = import.meta.env.VITE_API_BASE_URL

let listRequests: URL[] = []
let searchRequests: URL[] = []
let postRequests: CustomerPayload[] = []
let putRequests: Array<{ id: number; payload: CustomerPayload }> = []
let deleteRequests: number[] = []

function customer(overrides: Partial<CustomerDto> = {}): CustomerDto {
  return {
    id: 3,
    name: 'Juan Pérez',
    identification_number: '90010100123',
    phone: '+53 555-2001',
    email: 'juan.perez@example.com',
    address: 'Baracoa, Guantánamo',
    created_at: '2026-11-18T09:30:00',
    purchase_count: 4,
    last_purchase_at: '2026-11-18T09:30:00',
    total_purchased: '150.50',
    ...overrides,
  }
}

function listResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  listRequests.push(url)

  const skip = Number(url.searchParams.get('skip') ?? '0')
  const limit = Number(url.searchParams.get('limit') ?? '20')
  const page = Math.floor(skip / limit) + 1
  const totalItems = 45
  const totalPages = Math.ceil(totalItems / limit)

  return HttpResponse.json({
    success: true,
    data: [
      customer({ id: skip + 1 }),
      customer({
        id: skip + 2,
        name: 'María Rodríguez',
        identification_number: '91030500456',
        phone: '+53 555-2002',
        email: 'maria.rodriguez@example.com',
        address: 'Baracoa, Guantánamo',
      }),
    ],
    pagination: {
      page,
      page_size: limit,
      total_items: totalItems,
      total_pages: totalPages,
      has_next: page < totalPages,
      has_previous: page > 1,
    },
  })
}

function searchResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  searchRequests.push(url)

  return HttpResponse.json({
    success: true,
    data: [
      customer({
        id: 99,
        name: 'Cliente búsqueda',
        identification_number: 'CI-99',
      }),
    ],
    pagination: {
      page: 1,
      page_size: 50,
      total_items: 1,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    },
  })
}

const server = setupServer(
  mswHttp.get(`${API}/customers/search/`, searchResolver),
  mswHttp.get(`${API}/customers/`, listResolver),
  mswHttp.post(`${API}/customers/`, async ({ request }) => {
    postRequests.push((await request.json()) as CustomerPayload)

    return HttpResponse.json(
      {
        success: true,
        message: 'Customer created successfully',
        data: customer({ id: 50, name: 'Cliente Nuevo' }),
      },
      { status: 201 },
    )
  }),
  mswHttp.put(`${API}/customers/:id`, async ({ request, params }) => {
    putRequests.push({
      id: Number(params.id),
      payload: (await request.json()) as CustomerPayload,
    })

    return HttpResponse.json({
      success: true,
      message: 'Customer updated successfully',
      data: customer({ id: Number(params.id) }),
    })
  }),
  mswHttp.delete(`${API}/customers/:id`, ({ params }) => {
    deleteRequests.push(Number(params.id))

    return HttpResponse.json({
      success: true,
      message: 'Customer deleted successfully',
    })
  }),
)

function renderCustomersPage(role: UserRole = 'admin') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authContextValue(role)}>
        <MemoryRouter>
          <CustomersPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  listRequests = []
  searchRequests = []
  postRequests = []
  putRequests = []
  deleteRequests = []
})
afterAll(() => server.close())

describe('CustomersPage', () => {
  it('FR-CUST-01: consulta GET /customers con skip, limit, sort y order', async () => {
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()
    await waitFor(() => expect(listRequests).toHaveLength(1))

    const [request] = listRequests

    expect(request.pathname.endsWith('/customers/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('name')
    expect(request.searchParams.get('order')).toBe('asc')
  })

  it('FR-CUST-01: el contador usa pagination.total_items, no la cantidad de filas', async () => {
    renderCustomersPage()

    expect(
      await screen.findByText('45 clientes registrados'),
    ).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–20 de 45')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('FR-CUST-01: pagina con skip del servidor y reinicia el orden', async () => {
    const user = userEvent.setup()
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()
    await waitFor(() => expect(listRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(listRequests).toHaveLength(2))

    expect(listRequests[1].searchParams.get('skip')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cliente' }))
    await waitFor(() => expect(listRequests).toHaveLength(3))

    expect(listRequests[2].searchParams.get('skip')).toBe('0')
    expect(listRequests[2].searchParams.get('sort')).toBe('name')
    expect(listRequests[2].searchParams.get('order')).toBe('desc')
  })

  it('FR-CUST-03: Compras, Última compra y Total muestran los agregados reales', async () => {
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    const table = screen.getByRole('table')
    const headers = within(table).getAllByRole('columnheader')
    const purchasesIndex = headers.findIndex(
      (header) => header.textContent === 'Compras',
    )
    const lastPurchaseIndex = headers.findIndex(
      (header) => header.textContent === 'Última compra',
    )
    const totalIndex = headers.findIndex(
      (header) => header.textContent === 'Total (CUP)',
    )
    const firstRow = within(table).getAllByRole('row')[1]
    const cells = within(firstRow).getAllByRole('cell')

    expect(purchasesIndex).toBeGreaterThan(-1)
    expect(lastPurchaseIndex).toBeGreaterThan(-1)
    expect(totalIndex).toBeGreaterThan(-1)
    expect(cells[purchasesIndex]).toHaveTextContent('4')
    expect(cells[lastPurchaseIndex]).toHaveTextContent(
      formatDateTime('2026-11-18T09:30:00'),
    )
    expect(cells[totalIndex]).toHaveTextContent(/150,50\s*CUP/)
  })

  it('FR-CUST-01: los administradores ven crear, editar y eliminar', async () => {
    renderCustomersPage('admin')

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Nuevo cliente' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Editar Juan Pérez' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Eliminar Juan Pérez' }),
    ).toBeInTheDocument()
  })

  it('FR-CUST-01: los empleados solo pueden consultar', async () => {
    renderCustomersPage('employee')

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Nuevo cliente' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Editar / }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Eliminar / }),
    ).not.toBeInTheDocument()
  })

  it('FR-CUST-01: crea con POST /customers desde el modal', async () => {
    const user = userEvent.setup()
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Nuevo cliente' }))

    const dialog = screen.getByRole('dialog', { name: 'Nuevo cliente' })

    await user.type(
      within(dialog).getByLabelText('Nombre'),
      'Cliente Nuevo',
    )
    await user.type(
      within(dialog).getByLabelText('Identificación'),
      'CI-2026',
    )
    await user.type(within(dialog).getByLabelText('Teléfono'), '+53 555-3000')
    await user.type(
      within(dialog).getByLabelText('Correo electrónico'),
      'nuevo@example.com',
    )
    await user.type(within(dialog).getByLabelText('Dirección'), 'Baracoa')
    await user.click(
      within(dialog).getByRole('button', { name: 'Crear cliente' }),
    )

    await waitFor(() => expect(postRequests).toHaveLength(1))
    expect(postRequests[0]).toEqual({
      name: 'Cliente Nuevo',
      identification_number: 'CI-2026',
      phone: '+53 555-3000',
      email: 'nuevo@example.com',
      address: 'Baracoa',
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-CUST-01: edita con PUT /customers/{id} enviando el objeto completo', async () => {
    const user = userEvent.setup()
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Editar Juan Pérez' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Editar cliente' })
    const name = within(dialog).getByLabelText('Nombre')

    expect(name).toHaveValue('Juan Pérez')
    expect(within(dialog).getByLabelText('Identificación')).toHaveValue(
      '90010100123',
    )
    expect(within(dialog).getByLabelText('Teléfono')).toHaveValue(
      '+53 555-2001',
    )
    expect(within(dialog).getByLabelText('Correo electrónico')).toHaveValue(
      'juan.perez@example.com',
    )
    expect(within(dialog).getByLabelText('Dirección')).toHaveValue(
      'Baracoa, Guantánamo',
    )

    await user.clear(name)
    await user.type(name, 'Juan Pérez Actualizado')
    await user.click(
      within(dialog).getByRole('button', { name: 'Guardar cambios' }),
    )

    await waitFor(() => expect(putRequests).toHaveLength(1))
    expect(putRequests[0]).toEqual({
      id: 1,
      payload: {
        name: 'Juan Pérez Actualizado',
        identification_number: '90010100123',
        phone: '+53 555-2001',
        email: 'juan.perez@example.com',
        address: 'Baracoa, Guantánamo',
      },
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-CUST-01: pide confirmación y no elimina al cancelar', async () => {
    const user = userEvent.setup()
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar Juan Pérez' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Eliminar cliente' })

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(deleteRequests).toHaveLength(0)
  })

  it('FR-CUST-01: elimina con DELETE /customers/{id} solo después de confirmar', async () => {
    const user = userEvent.setup()
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar Juan Pérez' }),
    )
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Eliminar cliente' }),
      ).getByRole('button', { name: 'Eliminar' }),
    )

    await waitFor(() => expect(deleteRequests).toEqual([1]))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-CUST-01: busca con GET /customers/search/?q= y limit 50, sin orden', async () => {
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Buscar clientes' }),
      { target: { value: 'juan' } },
    )

    expect(searchRequests).toHaveLength(0)

    expect(await screen.findByText('Cliente búsqueda')).toBeInTheDocument()
    await waitFor(() => expect(searchRequests).toHaveLength(1))

    const [request] = searchRequests

    expect(request.pathname.endsWith('/customers/search/')).toBe(true)
    expect(request.searchParams.get('q')).toBe('juan')
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('50')
    expect(request.searchParams.has('sort')).toBe(false)
    expect(request.searchParams.has('order')).toBe(false)
    expect(
      screen.queryByRole('button', { name: 'Cliente' }),
    ).not.toBeInTheDocument()
  })

  it('FR-CUST-01: al limpiar la búsqueda vuelve a la lista', async () => {
    const user = userEvent.setup()
    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Buscar clientes' }),
      { target: { value: 'juan' } },
    )

    expect(await screen.findByText('Cliente búsqueda')).toBeInTheDocument()
    await waitFor(() => expect(searchRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }))

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Cliente' }),
    ).toBeInTheDocument()
  })

  it('SA-06: un 422 se mapea al campo y enfoca el primero', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.post(`${API}/customers/`, () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Validation error.',
            errors: [
              {
                field: 'body -> identification_number',
                message: 'La identificación ya está registrada.',
              },
            ],
          },
          { status: 422 },
        ),
      ),
    )

    renderCustomersPage()

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Nuevo cliente' }))

    const dialog = screen.getByRole('dialog', { name: 'Nuevo cliente' })
    const name = within(dialog).getByLabelText('Nombre')
    const identification = within(dialog).getByLabelText('Identificación')

    await user.type(name, 'Cliente Duplicado')
    await user.type(identification, 'CI-2026')
    await user.click(
      within(dialog).getByRole('button', { name: 'Crear cliente' }),
    )

    expect(
      await screen.findByText('La identificación ya está registrada.'),
    ).toBeInTheDocument()
    expect(identification).toHaveFocus()
    expect(
      screen.getByRole('dialog', { name: 'Nuevo cliente' }),
    ).toBeInTheDocument()
  })

  it('FR-CUST-01: muestra el vacío cuando no hay clientes', async () => {
    server.use(
      mswHttp.get(`${API}/customers/`, () =>
        HttpResponse.json({
          success: true,
          data: [],
          pagination: {
            page: 1,
            page_size: 20,
            total_items: 0,
            total_pages: 0,
            has_next: false,
            has_previous: false,
          },
        }),
      ),
    )

    renderCustomersPage()

    expect(
      await screen.findByText('No hay clientes registrados.'),
    ).toBeInTheDocument()
    expect(screen.getByText('0 clientes registrados')).toBeInTheDocument()
  })

  it('FR-CUST-01: muestra el error real y reintenta', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/customers/`, () => {
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [customer()],
          pagination: {
            page: 1,
            page_size: 20,
            total_items: 1,
            total_pages: 1,
            has_next: false,
            has_previous: false,
          },
        })
      }),
    )

    renderCustomersPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument()
    expect(calls).toBe(2)
  })
})
