import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { authContextValue } from '../../../test/auth'
import type {
  CategoryDto,
  ProductDto,
  ProductMovementDto,
} from '../types'
import { ProductDetailPage } from './ProductDetailPage'

const API = import.meta.env.VITE_API_BASE_URL

let movementRequests: URL[] = []
let batchRequests: URL[] = []

function product(overrides: Partial<ProductDto> = {}): ProductDto {
  return {
    id: 11,
    category_id: 3,
    name: 'Producto alpha',
    description: 'Descripción del producto',
    sku_or_barcode: 'SKU-A',
    unit_of_measure: 'Kilograms',
    base_price: '45.90',
    min_stock_threshold: 4,
    is_active: true,
    created_at: '2026-12-01T09:00:00',
    stock: 42,
    ...overrides,
  }
}

const category: CategoryDto = {
  id: 3,
  name: 'Despensa',
  description: null,
}

function movement(overrides: Partial<ProductMovementDto> = {}): ProductMovementDto {
  return {
    id: 1,
    product_id: 11,
    product_name: 'Producto alpha',
    batch_id: 5,
    batch_number: 'B-PRO-001',
    user_id: 2,
    username: 'vendedor',
    quantity_changed: 5,
    transaction_type: 'IN',
    sale_id: null,
    loss_id: null,
    notes: 'Recepción',
    performed_at: '2026-12-02T10:30:00',
    ...overrides,
  }
}

function movementsResponse(
  data: ProductMovementDto[],
  pagination: {
    page: number
    pageSize: number
    totalItems: number
    totalPages: number
  } = {
    page: 1,
    pageSize: 8,
    totalItems: data.length,
    totalPages: 1,
  },
) {
  return {
    success: true,
    data,
    pagination: {
      page: pagination.page,
      page_size: pagination.pageSize,
      total_items: pagination.totalItems,
      total_pages: pagination.totalPages,
      has_next: pagination.page < pagination.totalPages,
      has_previous: pagination.page > 1,
    },
  }
}

const defaultMovements = [
  movement(),
  movement({
    id: 2,
    quantity_changed: -2,
    transaction_type: 'OUT',
    notes: null,
    performed_at: '2026-12-03T11:00:00',
  }),
]

function movementsResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  movementRequests.push(url)

  return HttpResponse.json(movementsResponse(defaultMovements))
}

const server = setupServer(
  mswHttp.get(`${API}/products/:id`, ({ params }) =>
    HttpResponse.json({
      success: true,
      data: product({ id: Number(params.id) }),
    }),
  ),
  mswHttp.get(`${API}/categories/:id`, () =>
    HttpResponse.json({ success: true, data: category }),
  ),
  mswHttp.get(`${API}/inventory-transactions/`, movementsResolver),
  mswHttp.get(`${API}/batches/`, ({ request }) => {
    batchRequests.push(new URL(request.url))

    return HttpResponse.json({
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
    })
  }),
)

function renderDetailPage(initialEntry = '/products/11', role: UserRole = 'admin') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(
    [
      { path: '/products', element: <h1>Lista de productos</h1> },
      { path: '/products/:id', element: <ProductDetailPage /> },
    ],
    { initialEntries: [initialEntry] },
  )

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authContextValue(role)}>
        <RouterProvider router={router} />
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  movementRequests = []
  batchRequests = []
})
afterAll(() => server.close())

describe('ProductDetailPage', () => {
  it('FR-PROD-08: muestra producto, categoría, precio, unidad y movimientos filtrados', async () => {
    renderDetailPage()

    expect(
      await screen.findByRole('heading', { name: 'Producto alpha' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Despensa')).toBeInTheDocument()
    expect(screen.getByText('Kilogramos')).toBeInTheDocument()
    expect(screen.getByText(/45,90/)).toBeInTheDocument()
    expect(screen.getByText('Descripción del producto')).toBeInTheDocument()
    expect(screen.getByText('Activo')).toBeInTheDocument()

    const table = screen.getByRole('table', { name: 'Movimientos del producto' })
    expect(within(table).getByText('Entrada')).toBeInTheDocument()
    expect(within(table).getByText('Salida')).toBeInTheDocument()
    expect(within(table).getByText('+5')).toBeInTheDocument()
    expect(within(table).getByText('-2')).toBeInTheDocument()

    await waitFor(() => expect(movementRequests).toHaveLength(1))

    const [request] = movementRequests

    expect(request.pathname.endsWith('/inventory-transactions/')).toBe(true)
    expect(request.searchParams.get('product_id')).toBe('11')
    expect(request.searchParams.get('sort')).toBe('performed_at')
    expect(request.searchParams.get('order')).toBe('desc')
  })

  it('FR-PROD-07: el stock del detalle viene del backend, sin sumar lotes', async () => {
    renderDetailPage()

    await screen.findByRole('heading', { name: 'Producto alpha' })

    const stockLabel = screen.getByText('Stock')
    const stockItem = stockLabel.closest('div')

    expect(stockItem).not.toBeNull()
    expect(within(stockItem as HTMLElement).getByText('42')).toBeInTheDocument()
    expect(batchRequests).toHaveLength(0)
  })

  it('FR-PROD-09: no ofrece desactivar y el panel de lotes queda para el incremento de inventario', async () => {
    renderDetailPage()

    await screen.findByRole('heading', { name: 'Producto alpha' })

    expect(
      screen.queryByRole('button', { name: /desactivar/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(/el backend ya permite filtrar los lotes por producto/i),
    ).toBeInTheDocument()
    expect(batchRequests).toHaveLength(0)
  })

  it('FR-PROD-08: usa — si la categoría no está disponible', async () => {
    server.use(
      mswHttp.get(`${API}/categories/:id`, () =>
        HttpResponse.json({ detail: 'Category not found.' }, { status: 404 }),
      ),
    )

    renderDetailPage()

    await screen.findByRole('heading', { name: 'Producto alpha' })

    const categoryItem = screen.getByText('Categoría').closest('div')

    expect(categoryItem).not.toBeNull()
    expect(
      within(categoryItem as HTMLElement).getByText('—'),
    ).toBeInTheDocument()
  })

  it('FR-PROD-09: los empleados no ven el enlace de edición', async () => {
    renderDetailPage('/products/11', 'employee')

    await screen.findByRole('heading', { name: 'Producto alpha' })
    expect(
      screen.queryByRole('link', { name: 'Editar producto' }),
    ).not.toBeInTheDocument()
  })

  it('FR-PROD-09: los administradores ven el enlace de edición', async () => {
    renderDetailPage('/products/11', 'admin')

    await screen.findByRole('heading', { name: 'Producto alpha' })
    expect(
      screen.getByRole('link', { name: 'Editar producto' }),
    ).toHaveAttribute('href', '/products/11/edit')
  })

  it('FR-PROD-08: muestra el estado vacío cuando no hay movimientos', async () => {
    server.use(
      mswHttp.get(`${API}/inventory-transactions/`, ({ request }) => {
        movementRequests.push(new URL(request.url))

        return HttpResponse.json(movementsResponse([]))
      }),
    )

    renderDetailPage()

    expect(
      await screen.findByText('Sin movimientos registrados.'),
    ).toBeInTheDocument()
  })

  it('FR-PROD-08: pagina los movimientos en el servidor', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.get(`${API}/inventory-transactions/`, ({ request }) => {
        const url = new URL(request.url)
        movementRequests.push(url)

        const skip = Number(url.searchParams.get('skip') ?? '0')

        return HttpResponse.json(
          movementsResponse(skip === 0 ? [movement()] : [movement({ id: 9 })], {
            page: skip === 0 ? 1 : 2,
            pageSize: 8,
            totalItems: 9,
            totalPages: 2,
          }),
        )
      }),
    )

    renderDetailPage()

    await screen.findByRole('heading', { name: 'Producto alpha' })
    await waitFor(() => expect(movementRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página 2' }))

    await waitFor(() => expect(movementRequests).toHaveLength(2))
    expect(movementRequests[1].searchParams.get('skip')).toBe('8')
    expect(movementRequests[1].searchParams.get('product_id')).toBe('11')
  })

  it('FR-PROD-08: muestra que el producto ya no existe', async () => {
    server.use(
      mswHttp.get(`${API}/products/:id`, () =>
        HttpResponse.json({ detail: 'Product not found.' }, { status: 404 }),
      ),
    )

    renderDetailPage('/products/99')

    expect(
      await screen.findByText('El producto ya no existe.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('FR-PROD-08: rechaza un id inválido sin consultar el backend', async () => {
    renderDetailPage('/products/abc')

    expect(
      await screen.findByText('El producto solicitado no existe.'),
    ).toBeInTheDocument()
    expect(movementRequests).toHaveLength(0)
  })
})
