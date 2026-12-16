import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { authContextValue } from '../../../test/auth'
import type { ProductDto } from '../types'
import { ProductsPage } from './ProductsPage'

const API = import.meta.env.VITE_API_BASE_URL

let productRequests: URL[] = []
let searchRequests: URL[] = []

function product(overrides: Partial<ProductDto> = {}): ProductDto {
  return {
    id: 11,
    category_id: 3,
    name: 'Producto alpha',
    description: null,
    sku_or_barcode: 'SKU-A',
    unit_of_measure: 'Units',
    base_price: '45.90',
    min_stock_threshold: 4,
    is_active: true,
    created_at: '2026-12-01T09:00:00',
    stock: 42,
    ...overrides,
  }
}

const categoriesResponse = {
  success: true,
  data: [{ id: 3, name: 'Despensa', description: null }],
  pagination: {
    page: 1,
    page_size: 100,
    total_items: 1,
    total_pages: 1,
    has_next: false,
    has_previous: false,
  },
}

function productsResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  productRequests.push(url)

  const skip = Number(url.searchParams.get('skip') ?? '0')
  const limit = Number(url.searchParams.get('limit') ?? '20')
  const page = Math.floor(skip / limit) + 1
  const totalItems = 45
  const totalPages = Math.ceil(totalItems / limit)

  return HttpResponse.json({
    success: true,
    data: [
      product({ id: skip + 1 }),
      product({ id: skip + 2, name: 'Producto beta', sku_or_barcode: 'SKU-B' }),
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

  const skip = Number(url.searchParams.get('skip') ?? '0')
  const limit = Number(url.searchParams.get('limit') ?? '20')
  const page = Math.floor(skip / limit) + 1
  const totalItems = 45
  const totalPages = Math.ceil(totalItems / limit)

  return HttpResponse.json({
    success: true,
    data: [
      product({
        id: 900 + skip,
        name: 'Producto búsqueda',
        sku_or_barcode: 'SKU-S',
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

const server = setupServer(
  mswHttp.get(`${API}/categories/`, () => HttpResponse.json(categoriesResponse)),
  mswHttp.get(`${API}/products/search/`, searchResolver),
  mswHttp.get(`${API}/products/`, productsResolver),
)

function renderProductsPage(role: UserRole = 'admin') {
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
          <ProductsPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  productRequests = []
  searchRequests = []
})
afterAll(() => server.close())

describe('ProductsPage', () => {
  it('FR-PROD-01: consulta GET /products con skip, limit, sort y order', async () => {
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    await waitFor(() => expect(productRequests).toHaveLength(1))

    const [request] = productRequests

    expect(request.pathname.endsWith('/products/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('name')
    expect(request.searchParams.get('order')).toBe('asc')
  })

  it('FR-PROD-01: solo ofrece orden en los campos soportados', async () => {
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'Producto' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Precio base' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stock' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mínimo' })).toBeInTheDocument()

    for (const label of ['Categoría', 'Unidad', 'Estado']) {
      expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument()
    }
  })

  it('FR-PROD-01: ordenar reinicia a la página 1 y envía sort/order', async () => {
    const user = userEvent.setup()
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    await waitFor(() => expect(productRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página siguiente' }))
    await waitFor(() => expect(productRequests).toHaveLength(2))
    expect(productRequests[1].searchParams.get('skip')).toBe('20')

    await user.click(screen.getByRole('button', { name: 'Producto' }))
    await waitFor(() => expect(productRequests).toHaveLength(3))

    const request = productRequests[2]

    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('name')
    expect(request.searchParams.get('order')).toBe('desc')
  })

  it('FR-PROD-02: ordena por otro campo soportado y reinicia la página', async () => {
    const user = userEvent.setup()
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    await waitFor(() => expect(productRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(productRequests).toHaveLength(2))

    await user.click(screen.getByRole('button', { name: 'Precio base' }))
    await waitFor(() => expect(productRequests).toHaveLength(3))

    const request = productRequests[2]

    expect(request.searchParams.get('sort')).toBe('base_price')
    expect(request.searchParams.get('order')).toBe('asc')
    expect(request.searchParams.get('skip')).toBe('0')
  })

  it('FR-PROD-01: resuelve la categoría por catálogo sin inventar nombres', async () => {
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    expect(await screen.findAllByText('Despensa')).toHaveLength(2)
  })

  it('FR-PROD-02: usa pagination.total_items y pagina en el servidor', async () => {
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–20 de 45')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página 1' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('button', { name: 'Página 3' })).toBeInTheDocument()
  })

  it('FR-PROD-02: navega a una página numerada con skip del servidor', async () => {
    const user = userEvent.setup()
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    await waitFor(() => expect(productRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(productRequests).toHaveLength(2))

    expect(productRequests[1].searchParams.get('skip')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()
  })

  it('FR-PROD-02: muestra carga mientras llega la página', async () => {
    let release: (() => void) | undefined

    server.use(
      mswHttp.get(`${API}/products/`, async () => {
        await new Promise<void>((resolve) => {
          release = resolve
        })

        return HttpResponse.json({
          success: true,
          data: [product()],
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

    renderProductsPage()

    await waitFor(() => expect(release).toBeDefined())
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true')

    release?.()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
  })

  it('FR-PROD-02: muestra el vacío cuando no hay productos', async () => {
    server.use(
      mswHttp.get(`${API}/products/`, () =>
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

    renderProductsPage()

    expect(
      await screen.findByText('No hay productos registrados.'),
    ).toBeInTheDocument()
  })

  it('FR-PROD-02: el vacío ofrece una acción que recarga la lista', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/products/`, () => {
        calls += 1

        if (calls === 1) {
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
        }

        return HttpResponse.json({
          success: true,
          data: [product()],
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

    renderProductsPage()

    expect(
      await screen.findByText('No hay productos registrados.'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Actualizar' }))

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('FR-PROD-02: muestra el error real y reintenta', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/products/`, () => {
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [product()],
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

    renderProductsPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('FR-PROD-03: espera 300 ms y busca con GET /products/search/?q=', async () => {
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    const input = screen.getByRole('searchbox', {
      name: 'Buscar productos',
    })

    fireEvent.change(input, { target: { value: 'leche' } })

    expect(searchRequests).toHaveLength(0)

    expect(await screen.findByText('Producto búsqueda')).toBeInTheDocument()
    expect(searchRequests).toHaveLength(1)

    const [request] = searchRequests

    expect(request.pathname.endsWith('/products/search/')).toBe(true)
    expect(request.searchParams.get('q')).toBe('leche')
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.has('sort')).toBe(false)
    expect(request.searchParams.has('order')).toBe(false)
  })

  it('FR-PROD-03: la búsqueda no ofrece orden porque el endpoint no lo soporta', async () => {
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Producto' }),
    ).toBeInTheDocument()

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Buscar productos' }),
      { target: { value: 'leche' } },
    )

    expect(await screen.findByText('Producto búsqueda')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Producto' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Precio base' }),
    ).not.toBeInTheDocument()
  })

  it('FR-PROD-03: pagina los resultados de búsqueda conservando q', async () => {
    const user = userEvent.setup()
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Buscar productos' }),
      { target: { value: 'leche' } },
    )

    expect(await screen.findByText('Producto búsqueda')).toBeInTheDocument()
    await waitFor(() => expect(searchRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(searchRequests).toHaveLength(2))

    const request = searchRequests[1]

    expect(request.searchParams.get('q')).toBe('leche')
    expect(request.searchParams.get('skip')).toBe('20')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()
  })

  it('FR-PROD-03: al limpiar la búsqueda vuelve a la lista y a la ordenación', async () => {
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    await waitFor(() => expect(productRequests).toHaveLength(1))

    const input = screen.getByRole('searchbox', {
      name: 'Buscar productos',
    })

    fireEvent.change(input, { target: { value: 'leche' } })
    expect(await screen.findByText('Producto búsqueda')).toBeInTheDocument()

    fireEvent.change(input, { target: { value: '' } })

    expect(
      await screen.findByRole('button', { name: 'Producto' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    expect(input).toHaveValue('')
    await waitFor(() => expect(productRequests.length).toBeGreaterThanOrEqual(2))
  })

  it('FR-PROD-03: el vacío de búsqueda ofrece volver a la lista', async () => {
    server.use(
      mswHttp.get(`${API}/products/search/`, () =>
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

    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    const input = screen.getByRole('searchbox', {
      name: 'Buscar productos',
    })

    fireEvent.change(input, { target: { value: 'inexistente' } })

    expect(
      await screen.findByText('No se encontraron productos.'),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole('button', { name: 'Ver todos los productos' }),
    )

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    expect(input).toHaveValue('')
  })

  it('FR-PROD-04: los administradores ven crear, editar y eliminar', async () => {
    renderProductsPage('admin')

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    expect(
      screen.getByRole('link', { name: 'Nuevo producto' }),
    ).toHaveAttribute('href', '/products/new')
    expect(
      screen.getByRole('link', { name: 'Producto alpha' }),
    ).toHaveAttribute('href', '/products/1')
    expect(
      screen.getByRole('link', { name: 'Editar Producto alpha' }),
    ).toHaveAttribute('href', '/products/1/edit')
    expect(
      screen.getByRole('button', { name: 'Eliminar Producto alpha' }),
    ).toBeInTheDocument()
  })

  it('FR-PROD-04: los empleados no ven acciones de escritura', async () => {
    renderProductsPage('employee')

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Nuevo producto' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /^Editar / }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Eliminar / }),
    ).not.toBeInTheDocument()
  })

  it('FR-PROD-06: pide confirmación y no elimina al cancelar', async () => {
    const user = userEvent.setup()
    const deleteRequests: Request[] = []

    server.use(
      mswHttp.delete(`${API}/products/:id`, ({ request }) => {
        deleteRequests.push(request)

        return HttpResponse.json({ message: 'Product deleted successfully' })
      }),
    )

    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar Producto alpha' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Eliminar producto' })

    expect(within(dialog).getByText('Producto alpha')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(deleteRequests).toHaveLength(0)
  })

  it('FR-PROD-06: elimina el producto solo después de confirmar', async () => {
    const user = userEvent.setup()
    const deleteRequests: Request[] = []

    server.use(
      mswHttp.delete(`${API}/products/:id`, ({ request }) => {
        deleteRequests.push(request)

        return HttpResponse.json({ message: 'Product deleted successfully' })
      }),
    )

    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar Producto alpha' }),
    )
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Eliminar producto' }),
      ).getByRole('button', { name: 'Eliminar' }),
    )

    await waitFor(() => expect(deleteRequests).toHaveLength(1))
    expect(new URL(deleteRequests[0].url).pathname.endsWith('/products/1')).toBe(
      true,
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-PROD-06: muestra el error real y conserva el producto si falla', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.delete(`${API}/products/:id`, () =>
        HttpResponse.json(
          {
            detail:
              'This product cannot be deleted because it is referenced by inventory, sales or transactions.',
          },
          { status: 400 },
        ),
      ),
    )

    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar Producto alpha' }),
    )
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Eliminar producto' }),
      ).getByRole('button', { name: 'Eliminar' }),
    )

    expect(
      await screen.findByText(
        'No se puede eliminar: tiene lotes, ventas o movimientos asociados.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('dialog', { name: 'Eliminar producto' }),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('table')).getByText('Producto alpha'),
    ).toBeInTheDocument()
  })

  it('FR-PROD-07: la columna Stock muestra el stock derivado del backend', async () => {
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()

    const table = screen.getByRole('table')
    const headers = within(table).getAllByRole('columnheader')
    const stockIndex = headers.findIndex((header) =>
      header.textContent?.startsWith('Stock'),
    )
    const firstRow = within(table).getAllByRole('row')[1]
    const cells = within(firstRow).getAllByRole('cell')

    expect(stockIndex).toBeGreaterThan(-1)
    expect(cells[stockIndex]).toHaveTextContent('42')
  })

  it('FR-PROD-07: ordena por stock en el servidor', async () => {
    const user = userEvent.setup()
    renderProductsPage()

    expect(await screen.findByText('Producto alpha')).toBeInTheDocument()
    await waitFor(() => expect(productRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Stock' }))
    await waitFor(() => expect(productRequests).toHaveLength(2))

    expect(productRequests[1].searchParams.get('sort')).toBe('stock')
    expect(productRequests[1].searchParams.get('order')).toBe('asc')
    expect(productRequests[1].searchParams.get('skip')).toBe('0')
  })
})
