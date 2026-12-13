import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { authContextValue } from '../../../test/auth'
import type { CatalogItemDto, InventoryBatchDto } from '../types'
import { BatchesPage } from './BatchesPage'

const API = import.meta.env.VITE_API_BASE_URL

let batchRequests: URL[] = []
let deleteRequests: number[] = []

function batch(
  overrides: Partial<InventoryBatchDto> = {},
): InventoryBatchDto {
  return {
    id: 1,
    product_id: 11,
    supplier_id: 4,
    batch_number: 'B-LEC-001',
    initial_quantity: 60,
    current_quantity: 14,
    cost_price: '180.00',
    selling_price: '250.00',
    expiration_date: '2026-12-18',
    notes: null,
    created_by_user_id: 1,
    received_date: '2026-11-18T09:30:00',
    ...overrides,
  }
}

const pagination = (page: number, limit: number, totalItems = 45) => {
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

function catalogResponse(data: CatalogItemDto[]) {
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

const productsResponse = catalogResponse([
  { id: 11, name: 'Leche entera 1L' },
  { id: 12, name: 'Pan de molde' },
])

const suppliersResponse = catalogResponse([
  { id: 4, name: 'Distribuidora Oriente' },
  { id: 5, name: 'Alimentos Baracoa' },
])

function batchesResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  batchRequests.push(url)

  const skip = Number(url.searchParams.get('skip') ?? '0')
  const limit = Number(url.searchParams.get('limit') ?? '20')
  const page = Math.floor(skip / limit) + 1

  return HttpResponse.json({
    success: true,
    data: [
      batch({ id: skip + 1 }),
      batch({
        id: skip + 2,
        batch_number: 'B-PAN-002',
        product_id: 12,
        supplier_id: 5,
        current_quantity: 0,
      }),
    ],
    pagination: pagination(page, limit),
  })
}

const server = setupServer(
  mswHttp.get(`${API}/products/`, () => HttpResponse.json(productsResponse)),
  mswHttp.get(`${API}/suppliers/`, () => HttpResponse.json(suppliersResponse)),
  mswHttp.get(`${API}/batches/`, batchesResolver),
  mswHttp.delete(`${API}/batches/:id`, ({ params }) => {
    deleteRequests.push(Number(params.id))

    return HttpResponse.json({
      success: true,
      message: 'Inventory batch deleted successfully',
    })
  }),
)

function renderBatchesPage(role: UserRole = 'admin') {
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
          <BatchesPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  batchRequests = []
  deleteRequests = []
})
afterAll(() => server.close())

describe('BatchesPage', () => {
  it('FR-INV-01: consulta GET /batches con skip, limit, sort y order', async () => {
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()
    await waitFor(() => expect(batchRequests).toHaveLength(1))

    const [request] = batchRequests

    expect(request.pathname.endsWith('/batches/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('received_date')
    expect(request.searchParams.get('order')).toBe('desc')
  })

  it('FR-INV-01: solo ofrece orden en los campos soportados', async () => {
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    for (const label of ['Recibido', 'Vence', 'Disponible', 'Costo', 'Venta']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }

    for (const label of ['Lote', 'Producto', 'Proveedor', 'Inicial']) {
      expect(
        screen.queryByRole('button', { name: label }),
      ).not.toBeInTheDocument()
    }
  })

  it('FR-INV-01: ordenar por otro campo envía sort/order y vuelve a la página 1', async () => {
    const user = userEvent.setup()
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()
    await waitFor(() => expect(batchRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página siguiente' }))
    await waitFor(() => expect(batchRequests).toHaveLength(2))
    expect(batchRequests[1].searchParams.get('skip')).toBe('20')

    await user.click(screen.getByRole('button', { name: 'Vence' }))
    await waitFor(() => expect(batchRequests).toHaveLength(3))

    const request = batchRequests[2]

    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('sort')).toBe('expiration_date')
    expect(request.searchParams.get('order')).toBe('asc')
  })

  it('FR-INV-01: alternar el orden del campo activo invierte la dirección', async () => {
    const user = userEvent.setup()
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()
    await waitFor(() => expect(batchRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Recibido' }))
    await waitFor(() => expect(batchRequests).toHaveLength(2))

    expect(batchRequests[1].searchParams.get('sort')).toBe('received_date')
    expect(batchRequests[1].searchParams.get('order')).toBe('asc')
    expect(batchRequests[1].searchParams.get('skip')).toBe('0')
  })

  it('FR-INV-01: resuelve producto y proveedor por catálogo', async () => {
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    expect(await screen.findByText('Leche entera 1L')).toBeInTheDocument()
    expect(await screen.findByText('Distribuidora Oriente')).toBeInTheDocument()
  })

  it('FR-INV-01: muestra — si el catálogo no trae el producto o el proveedor', async () => {
    server.use(
      mswHttp.get(`${API}/batches/`, ({ request }) => {
        const url = new URL(request.url)
        batchRequests.push(url)

        return HttpResponse.json({
          success: true,
          data: [batch({ product_id: 999, supplier_id: 998 })],
          pagination: pagination(1, 20, 1),
        })
      }),
    )

    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    const table = screen.getByRole('table')
    const headers = within(table).getAllByRole('columnheader')
    const productIndex = headers.findIndex(
      (header) => header.textContent === 'Producto',
    )
    const supplierIndex = headers.findIndex(
      (header) => header.textContent === 'Proveedor',
    )
    const cells = within(within(table).getAllByRole('row')[1]).getAllByRole(
      'cell',
    )

    expect(productIndex).toBeGreaterThan(-1)
    expect(supplierIndex).toBeGreaterThan(-1)
    expect(cells[productIndex]).toHaveTextContent('—')
    expect(cells[supplierIndex]).toHaveTextContent('—')
  })

  it('FR-INV-01: usa pagination.total_items y pagina en el servidor', async () => {
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    expect(screen.getByText('45 lotes registrados')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–20 de 45')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(batchRequests).toHaveLength(2))

    expect(batchRequests[1].searchParams.get('skip')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()
  })

  it('FR-INV-01: muestra el vacío cuando no hay lotes', async () => {
    server.use(
      mswHttp.get(`${API}/batches/`, ({ request }) => {
        batchRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(1, 20, 0),
        })
      }),
    )

    renderBatchesPage()

    expect(
      await screen.findByText('No hay lotes registrados.'),
    ).toBeInTheDocument()
  })

  it('FR-INV-01: muestra el error real y reintenta', async () => {    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/batches/`, ({ request }) => {
        batchRequests.push(new URL(request.url))
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [batch()],
          pagination: pagination(1, 20, 1),
        })
      }),
    )

    renderBatchesPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('FR-INV-02: deshabilita los filtros y explica que llegarán en el incremento de inventario', async () => {
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    const supplier = screen.getByLabelText('Proveedor')
    const expiration = screen.getByLabelText('Vencimiento')
    const hasStock = screen.getByLabelText('Solo con stock')

    expect(supplier).toBeDisabled()
    expect(expiration).toBeDisabled()
    expect(hasStock).toBeDisabled()

    expect(
      screen.getByText(/próximo incremento de inventario/i),
    ).toBeInTheDocument()

    expect(supplier).toHaveAccessibleDescription(
      /próximo incremento de inventario/i,
    )
    expect(expiration).toHaveAccessibleDescription(
      /próximo incremento de inventario/i,
    )
    expect(hasStock).toHaveAccessibleDescription(
      /próximo incremento de inventario/i,
    )
  })

  it('FR-INV-02: no envía filtros al backend ni filtra filas en cliente', async () => {
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()
    expect(await screen.findByText('B-PAN-002')).toBeInTheDocument()
    await waitFor(() => expect(batchRequests).toHaveLength(1))

    expect([...batchRequests[0].searchParams.keys()].sort()).toEqual([
      'limit',
      'order',
      'skip',
      'sort',
    ])

    const zeroStockRow = screen.getByText('B-PAN-002').closest('tr')

    expect(zeroStockRow).not.toBeNull()
    expect(
      within(zeroStockRow as HTMLElement).getByText('0'),
    ).toBeInTheDocument()
  })

  it('FR-INV-08: el admin confirma y elimina el lote con DELETE /batches/{id}', async () => {
    const user = userEvent.setup()
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar lote B-LEC-001' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Eliminar lote' })

    expect(
      within(dialog).getByText(/no tiene ventas, pérdidas ni movimientos/),
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(deleteRequests).toEqual([1]))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-INV-08: cancelar la confirmación no elimina el lote', async () => {
    const user = userEvent.setup()
    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar lote B-LEC-001' }),
    )
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Eliminar lote' }),
      ).getByRole('button', { name: 'Cancelar' }),
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(deleteRequests).toHaveLength(0)
  })

  it('FR-INV-08: el empleado no puede eliminar lotes', async () => {
    renderBatchesPage('employee')

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    expect(
      screen.queryByRole('button', { name: /^Eliminar lote/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('columnheader', { name: 'Acciones' }),
    ).not.toBeInTheDocument()
  })

  it('FR-INV-08: muestra el error real cuando el backend no permite eliminar', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.delete(`${API}/batches/:id`, () =>
        HttpResponse.json(
          { detail: 'Cannot delete a batch used in sales.' },
          { status: 400 },
        ),
      ),
    )

    renderBatchesPage()

    expect(await screen.findByText('B-LEC-001')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar lote B-LEC-001' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Eliminar lote' })

    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(
      await within(dialog).findByText(
        'No se puede eliminar el lote porque tiene ventas asociadas.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Eliminar lote' })).toBeInTheDocument()
    expect(deleteRequests).toHaveLength(0)
  })
})
