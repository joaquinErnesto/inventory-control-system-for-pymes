import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { ProductDto, ProductPayload } from '../types'
import { ProductFormPage } from './ProductFormPage'

const API = import.meta.env.VITE_API_BASE_URL

let postRequests: ProductPayload[] = []
let putRequests: Array<{ id: number; payload: ProductPayload }> = []

function product(overrides: Partial<ProductDto> = {}): ProductDto {
  return {
    id: 7,
    category_id: 3,
    name: 'Producto alpha',
    description: null,
    sku_or_barcode: null,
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

const server = setupServer(
  mswHttp.get(`${API}/categories/`, () => HttpResponse.json(categoriesResponse)),
  mswHttp.get(`${API}/products/:id`, ({ params }) =>
    HttpResponse.json({
      success: true,
      data: product({ id: Number(params.id) }),
    }),
  ),
  mswHttp.post(`${API}/products/`, async ({ request }) => {
    postRequests.push((await request.json()) as ProductPayload)

    return HttpResponse.json(
      { success: true, data: product() },
      { status: 201 },
    )
  }),
  mswHttp.put(`${API}/products/:id`, async ({ request, params }) => {
    putRequests.push({
      id: Number(params.id),
      payload: (await request.json()) as ProductPayload,
    })

    return HttpResponse.json({
      success: true,
      data: product({ id: Number(params.id) }),
    })
  }),
)

function renderFormPage(initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(
    [
      { path: '/products', element: <h1>Lista de productos</h1> },
      { path: '/products/new', element: <ProductFormPage /> },
      { path: '/products/:id/edit', element: <ProductFormPage /> },
    ],
    { initialEntries: [initialEntry] },
  )

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Nombre'), 'Producto nuevo')
  await user.selectOptions(screen.getByLabelText('Categoría'), '3')
  await user.type(screen.getByLabelText('Precio base (CUP)'), '12.50')
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  postRequests = []
  putRequests = []
})
afterAll(() => server.close())

describe('ProductFormPage', () => {
  it('FR-PROD-04: crea con POST /products y envía el objeto completo', async () => {
    const user = userEvent.setup()

    renderFormPage('/products/new')

    expect(
      await screen.findByRole('heading', { name: 'Nuevo producto' }),
    ).toBeInTheDocument()

    await fillRequiredFields(user)
    await user.type(
      screen.getByLabelText('SKU o código de barras'),
      'SKU-N',
    )
    await user.type(screen.getByLabelText('Descripción'), 'Descripción nueva')
    await user.click(screen.getByRole('button', { name: 'Crear producto' }))

    await waitFor(() => expect(postRequests).toHaveLength(1))

    expect(postRequests[0]).toEqual({
      name: 'Producto nuevo',
      category_id: 3,
      description: 'Descripción nueva',
      sku_or_barcode: 'SKU-N',
      unit_of_measure: 'Units',
      base_price: '12.50',
      min_stock_threshold: 0,
      is_active: true,
    })
    expect(
      await screen.findByRole('heading', { name: 'Lista de productos' }),
    ).toBeInTheDocument()
  })

  it('FR-PROD-04: edita con PUT /products/{id} y envía el objeto completo', async () => {
    const user = userEvent.setup()

    renderFormPage('/products/7/edit')

    const name = await screen.findByLabelText('Nombre')

    await waitFor(() => expect(name).toHaveValue('Producto alpha'))
    expect(screen.getByLabelText('Categoría')).toHaveValue('3')
    expect(screen.getByLabelText('Precio base (CUP)')).toHaveValue('45.90')
    expect(
      screen.getByRole('checkbox', { name: 'Producto activo' }),
    ).toBeChecked()

    await user.clear(name)
    await user.type(name, 'Producto editado')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(putRequests).toHaveLength(1))

    expect(putRequests[0]).toEqual({
      id: 7,
      payload: {
        name: 'Producto editado',
        category_id: 3,
        description: null,
        sku_or_barcode: null,
        unit_of_measure: 'Units',
        base_price: '45.90',
        min_stock_threshold: 4,
        is_active: true,
      },
    })
    expect(
      await screen.findByRole('heading', { name: 'Lista de productos' }),
    ).toBeInTheDocument()
  })

  it('FR-PROD-05: valida antes de enviar y enfoca el primer error', async () => {
    const user = userEvent.setup()

    renderFormPage('/products/new')

    const name = await screen.findByLabelText('Nombre')
    await user.click(screen.getByRole('button', { name: 'Crear producto' }))

    expect(
      await screen.findByText('El nombre debe tener al menos 3 caracteres.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Selecciona una categoría.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa el precio base.')).toBeInTheDocument()
    expect(name).toHaveFocus()
    expect(postRequests).toHaveLength(0)
  })

  it('FR-PROD-05: mapea los errores 422 a su campo y lo enfoca', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.post(`${API}/products/`, () =>
        HttpResponse.json(
          {
            detail: [
              {
                loc: ['body', 'name'],
                msg: 'String should have at least 3 characters',
              },
            ],
          },
          { status: 422 },
        ),
      ),
    )

    renderFormPage('/products/new')
    await fillRequiredFields(user)
    await user.click(screen.getByRole('button', { name: 'Crear producto' }))

    expect(
      await screen.findByText('String should have at least 3 characters'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveFocus()
    expect(
      screen.getByRole('heading', { name: 'Nuevo producto' }),
    ).toBeInTheDocument()
  })

  it('FR-PROD-04: muestra el rechazo real del backend', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.post(`${API}/products/`, () =>
        HttpResponse.json(
          {
            detail:
              'A product with this SKU or barcode already exists.',
          },
          { status: 400 },
        ),
      ),
    )

    renderFormPage('/products/new')
    await fillRequiredFields(user)
    await user.click(screen.getByRole('button', { name: 'Crear producto' }))

    expect(
      await screen.findByText(
        'Ya existe un producto con este SKU o código de barras.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Nuevo producto' }),
    ).toBeInTheDocument()
  })

  it('FR-PROD-04: muestra que el producto ya no existe al editar', async () => {
    server.use(
      mswHttp.get(`${API}/products/:id`, () =>
        HttpResponse.json({ detail: 'Product not found.' }, { status: 404 }),
      ),
    )

    renderFormPage('/products/99/edit')

    expect(
      await screen.findByText('El producto ya no existe.'),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: 'Volver a productos' }).length,
    ).toBeGreaterThan(0)
  })

  it('FR-PROD-04: rechaza un id de producto inválido', async () => {
    renderFormPage('/products/abc/edit')

    expect(
      await screen.findByText('El producto solicitado no existe.'),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument()
  })

  it('FR-UI-04: bloquea el botón mientras guarda', async () => {
    const user = userEvent.setup()
    let release: (() => void) | undefined

    server.use(
      mswHttp.post(`${API}/products/`, async () => {
        await new Promise<void>((resolve) => {
          release = resolve
        })

        return HttpResponse.json(
          { success: true, data: product() },
          { status: 201 },
        )
      }),
    )

    renderFormPage('/products/new')
    await fillRequiredFields(user)
    await user.click(screen.getByRole('button', { name: 'Crear producto' }))

    expect(
      await screen.findByRole('button', { name: 'Guardando…' }),
    ).toBeDisabled()

    release?.()

    expect(
      await screen.findByRole('heading', { name: 'Lista de productos' }),
    ).toBeInTheDocument()
  })
})
