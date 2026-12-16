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
import type { SupplierDto, SupplierPayload } from '../types'
import { SuppliersPage } from './SuppliersPage'

const API = import.meta.env.VITE_API_BASE_URL

let listRequests: URL[] = []
let searchRequests: URL[] = []
let postRequests: SupplierPayload[] = []
let putRequests: Array<{ id: number; payload: SupplierPayload }> = []
let deleteRequests: number[] = []

function supplier(overrides: Partial<SupplierDto> = {}): SupplierDto {
  return {
    id: 3,
    name: 'Distribuidora Oriente',
    contact_person: 'Marta Sánchez',
    phone: '+53 21 64 2210',
    email: 'ventas@oriente.cu',
    address: 'Calle Martí #104, Guantánamo',
    is_active: true,
    created_at: '2026-11-18T09:30:00',
    batch_count: 4,
    last_entry_at: '2026-11-18T09:30:00',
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
      supplier({ id: skip + 1 }),
      supplier({
        id: skip + 2,
        name: 'Lácteos Guantánamo',
        contact_person: 'José Ramírez',
        phone: '+53 21 32 5588',
        email: 'pedidos@lacteosgtm.cu',
        address: 'Km 3½ Carretera El Salvador',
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
    data: [supplier({ id: 99, name: 'Proveedor búsqueda' })],
    pagination: {
      page: 1,
      page_size: 20,
      total_items: 1,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    },
  })
}

const server = setupServer(
  mswHttp.get(`${API}/suppliers/search/`, searchResolver),
  mswHttp.get(`${API}/suppliers/`, listResolver),
  mswHttp.post(`${API}/suppliers/`, async ({ request }) => {
    postRequests.push((await request.json()) as SupplierPayload)

    return HttpResponse.json(
      {
        success: true,
        message: 'Supplier created successfully',
        data: supplier(),
      },
      { status: 201 },
    )
  }),
  mswHttp.put(`${API}/suppliers/:id`, async ({ request, params }) => {
    putRequests.push({
      id: Number(params.id),
      payload: (await request.json()) as SupplierPayload,
    })

    return HttpResponse.json({
      success: true,
      message: 'Supplier updated successfully',
      data: supplier({ id: Number(params.id) }),
    })
  }),
  mswHttp.delete(`${API}/suppliers/:id`, ({ params }) => {
    deleteRequests.push(Number(params.id))

    return HttpResponse.json({
      success: true,
      message: 'Supplier deleted successfully',
    })
  }),
)

function renderSuppliersPage(role: UserRole = 'admin') {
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
          <SuppliersPage />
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

describe('SuppliersPage', () => {
  it('FR-SUP-01: consulta GET /suppliers con skip, limit, sort y order', async () => {
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()
    await waitFor(() => expect(listRequests).toHaveLength(1))

    const [request] = listRequests

    expect(request.pathname.endsWith('/suppliers/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('name')
    expect(request.searchParams.get('order')).toBe('asc')
  })

  it('FR-SUP-01: el contador usa pagination.total_items, no la cantidad de filas', async () => {
    renderSuppliersPage()

    expect(
      await screen.findByText('45 proveedores registrados'),
    ).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–20 de 45')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('FR-SUP-01: pagina con skip del servidor y reinicia el orden', async () => {
    const user = userEvent.setup()
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()
    await waitFor(() => expect(listRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(listRequests).toHaveLength(2))

    expect(listRequests[1].searchParams.get('skip')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Proveedor' }))
    await waitFor(() => expect(listRequests).toHaveLength(3))

    expect(listRequests[2].searchParams.get('skip')).toBe('0')
    expect(listRequests[2].searchParams.get('sort')).toBe('name')
    expect(listRequests[2].searchParams.get('order')).toBe('desc')
  })

  it('FR-SUP-03: Lotes y Última entrada muestran los agregados reales', async () => {
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    const table = screen.getByRole('table')
    const headers = within(table).getAllByRole('columnheader')
    const batchesIndex = headers.findIndex(
      (header) => header.textContent === 'Lotes',
    )
    const lastEntryIndex = headers.findIndex(
      (header) => header.textContent === 'Última entrada',
    )
    const firstRow = within(table).getAllByRole('row')[1]
    const cells = within(firstRow).getAllByRole('cell')

    expect(batchesIndex).toBeGreaterThan(-1)
    expect(lastEntryIndex).toBeGreaterThan(-1)
    expect(cells[batchesIndex]).toHaveTextContent('4')
    expect(cells[lastEntryIndex]).toHaveTextContent(
      formatDateTime('2026-11-18T09:30:00'),
    )
  })

  it('FR-SUP-01: los administradores ven crear, editar y eliminar', async () => {
    renderSuppliersPage('admin')

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Nuevo proveedor' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Editar Distribuidora Oriente' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Eliminar Distribuidora Oriente' }),
    ).toBeInTheDocument()
  })

  it('FR-SUP-01: los empleados solo pueden consultar', async () => {
    renderSuppliersPage('employee')

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Nuevo proveedor' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Editar / }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Eliminar / }),
    ).not.toBeInTheDocument()
  })

  it('FR-SUP-01: crea con POST /suppliers desde el modal', async () => {
    const user = userEvent.setup()
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Nuevo proveedor' }))

    const dialog = screen.getByRole('dialog', { name: 'Nuevo proveedor' })

    await user.type(
      within(dialog).getByLabelText('Nombre'),
      'Distribuidora Costa',
    )
    await user.type(
      within(dialog).getByLabelText('Persona de contacto'),
      'Ana Pérez',
    )
    await user.type(within(dialog).getByLabelText('Teléfono'), '+53 21 55 0101')
    await user.type(
      within(dialog).getByLabelText('Correo electrónico'),
      'ventas@costa.cu',
    )
    await user.type(
      within(dialog).getByLabelText('Dirección'),
      'Avenida 9 #12, Guantánamo',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Crear proveedor' }),
    )

    await waitFor(() => expect(postRequests).toHaveLength(1))
    expect(postRequests[0]).toEqual({
      name: 'Distribuidora Costa',
      contact_person: 'Ana Pérez',
      phone: '+53 21 55 0101',
      email: 'ventas@costa.cu',
      address: 'Avenida 9 #12, Guantánamo',
      is_active: true,
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-SUP-01: edita con PUT /suppliers/{id} enviando el objeto completo', async () => {
    const user = userEvent.setup()
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Editar Distribuidora Oriente' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Editar proveedor' })
    const name = within(dialog).getByLabelText('Nombre')

    expect(name).toHaveValue('Distribuidora Oriente')
    expect(within(dialog).getByLabelText('Persona de contacto')).toHaveValue(
      'Marta Sánchez',
    )
    expect(within(dialog).getByLabelText('Teléfono')).toHaveValue(
      '+53 21 64 2210',
    )
    expect(within(dialog).getByLabelText('Correo electrónico')).toHaveValue(
      'ventas@oriente.cu',
    )
    expect(within(dialog).getByLabelText('Dirección')).toHaveValue(
      'Calle Martí #104, Guantánamo',
    )

    await user.clear(name)
    await user.type(name, 'Distribuidora Oriente Norte')
    await user.click(within(dialog).getByLabelText('Proveedor activo'))
    await user.click(
      within(dialog).getByRole('button', { name: 'Guardar cambios' }),
    )

    await waitFor(() => expect(putRequests).toHaveLength(1))
    expect(putRequests[0]).toEqual({
      id: 1,
      payload: {
        name: 'Distribuidora Oriente Norte',
        contact_person: 'Marta Sánchez',
        phone: '+53 21 64 2210',
        email: 'ventas@oriente.cu',
        address: 'Calle Martí #104, Guantánamo',
        is_active: false,
      },
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-SUP-01: pide confirmación y no elimina al cancelar', async () => {
    const user = userEvent.setup()
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar Distribuidora Oriente' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Eliminar proveedor' })

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(deleteRequests).toHaveLength(0)
  })

  it('FR-SUP-01: elimina con DELETE /suppliers/{id} solo después de confirmar', async () => {
    const user = userEvent.setup()
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar Distribuidora Oriente' }),
    )
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Eliminar proveedor' }),
      ).getByRole('button', { name: 'Eliminar' }),
    )

    await waitFor(() => expect(deleteRequests).toEqual([1]))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-SUP-01: busca con GET /suppliers/search/?q= y sin orden', async () => {
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Buscar proveedores' }),
      { target: { value: 'oriente' } },
    )

    expect(searchRequests).toHaveLength(0)

    expect(await screen.findByText('Proveedor búsqueda')).toBeInTheDocument()
    await waitFor(() => expect(searchRequests).toHaveLength(1))

    const [request] = searchRequests

    expect(request.pathname.endsWith('/suppliers/search/')).toBe(true)
    expect(request.searchParams.get('q')).toBe('oriente')
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.has('sort')).toBe(false)
    expect(request.searchParams.has('order')).toBe(false)
    expect(
      screen.queryByRole('button', { name: 'Proveedor' }),
    ).not.toBeInTheDocument()
  })

  it('FR-SUP-01: al limpiar la búsqueda vuelve a la lista', async () => {
    const user = userEvent.setup()
    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Buscar proveedores' }),
      { target: { value: 'oriente' } },
    )

    expect(await screen.findByText('Proveedor búsqueda')).toBeInTheDocument()
    await waitFor(() => expect(searchRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }))

    expect(
      await screen.findByText('Distribuidora Oriente'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Proveedor' }),
    ).toBeInTheDocument()
  })

  it('SA-06: un 422 se mapea al campo y enfoca el primero', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.post(`${API}/suppliers/`, () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Validation error.',
            errors: [
              {
                field: 'body -> name',
                message: 'El nombre ya está registrado.',
              },
            ],
          },
          { status: 422 },
        ),
      ),
    )

    renderSuppliersPage()

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Nuevo proveedor' }))

    const dialog = screen.getByRole('dialog', { name: 'Nuevo proveedor' })
    const name = within(dialog).getByLabelText('Nombre')

    await user.type(name, 'Distribuidora Oriente')
    await user.click(
      within(dialog).getByRole('button', { name: 'Crear proveedor' }),
    )

    expect(
      await screen.findByText('El nombre ya está registrado.'),
    ).toBeInTheDocument()
    expect(name).toHaveFocus()
    expect(
      screen.getByRole('dialog', { name: 'Nuevo proveedor' }),
    ).toBeInTheDocument()
  })

  it('FR-SUP-01: muestra el vacío cuando no hay proveedores', async () => {
    server.use(
      mswHttp.get(`${API}/suppliers/`, () =>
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

    renderSuppliersPage()

    expect(
      await screen.findByText('No hay proveedores registrados.'),
    ).toBeInTheDocument()
    expect(screen.getByText('0 proveedores registrados')).toBeInTheDocument()
  })

  it('FR-SUP-01: muestra el error real y reintenta', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/suppliers/`, () => {
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [supplier()],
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

    renderSuppliersPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()
    expect(calls).toBe(2)
  })
})
