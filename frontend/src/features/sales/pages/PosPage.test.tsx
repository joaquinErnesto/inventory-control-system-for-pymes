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
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PosLayout } from '../../../layouts/PosLayout'
import type { PaginationMeta } from '../../../shared/types/api'
import type {
  PosProductDto,
  SalePayload,
  SellableBatchDto,
} from '../types'
import { PosPage } from './PosPage'

const API = import.meta.env.VITE_API_BASE_URL

let productRequests: URL[] = []
let batchRequests: URL[] = []
let saleRequests: SalePayload[] = []

function product(overrides: Partial<PosProductDto> = {}): PosProductDto {
  return {
    id: 11,
    name: 'Leche entera 1L',
    sku_or_barcode: 'SKU-LEC-01',
    unit_of_measure: 'Units',
    ...overrides,
  }
}

function batch(overrides: Partial<SellableBatchDto> = {}): SellableBatchDto {
  return {
    id: 31,
    product_id: 11,
    batch_number: 'B-LEC-001',
    current_quantity: 5,
    selling_price: '250.00',
    expiration_date: '2026-12-18',
    received_date: '2026-11-18T09:30:00',
    ...overrides,
  }
}

function pagination(totalItems: number): PaginationMeta {
  return {
    page: 1,
    page_size: 20,
    total_items: totalItems,
    total_pages: totalItems > 0 ? 1 : 0,
    has_next: false,
    has_previous: false,
  }
}

function productSearchResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  productRequests.push(url)

  return HttpResponse.json({
    success: true,
    data: [product()],
    pagination: pagination(1),
  })
}

function batchResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  batchRequests.push(url)

  return HttpResponse.json({
    success: true,
    data: [batch()],
    pagination: pagination(1),
  })
}

async function saleResolver({ request }: { request: Request }) {
  const payload = (await request.json()) as SalePayload
  saleRequests.push(payload)

  return HttpResponse.json(
    {
      success: true,
      message: 'Sale processed successfully.',
      data: {
        id: 45,
        customer_id: payload.customer_id,
        user_id: 2,
        payment_method: payload.payment_method,
        payment_status: payload.payment_status,
        total_amount: '500.00',
        sold_at: '2026-12-11T10:00:00',
        items: [],
      },
    },
    { status: 201 },
  )
}

const server = setupServer(
  mswHttp.get(`${API}/products/search/`, productSearchResolver),
  mswHttp.get(`${API}/batches/`, batchResolver),
  mswHttp.post(`${API}/sales/`, saleResolver),
)

function renderPosPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  const router = createMemoryRouter([
    {
      element: <PosLayout />,
      children: [{ index: true, element: <PosPage /> }],
    },
    {
      path: '/sales/:id/receipt',
      element: <h1>Recibo de la venta</h1>,
    },
  ])

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

function searchInput() {
  return screen.getByRole('searchbox', { name: 'Buscar productos' })
}

async function selectProduct() {
  fireEvent.change(searchInput(), { target: { value: 'leche' } })

  const selectButton = await screen.findByRole('button', {
    name: 'Seleccionar Leche entera 1L',
  })

  await userEvent.setup().click(selectButton)
}

async function addBatchToSale() {
  const addButton = await screen.findByRole('button', {
    name: 'Agregar lote B-LEC-001 a la venta',
  })

  await userEvent.setup().click(addButton)

  return screen.getByRole('complementary', { name: 'Venta actual' })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  productRequests = []
  batchRequests = []
  saleRequests = []
})
afterAll(() => server.close())

describe('PosPage', () => {
  it('FR-SALES-01: busca productos con GET /products/search/?q= después del debounce', async () => {
    renderPosPage()

    expect(
      screen.getByRole('heading', { name: 'Punto de venta' }),
    ).toBeInTheDocument()

    fireEvent.change(searchInput(), { target: { value: 'leche' } })

    expect(productRequests).toHaveLength(0)

    expect(await screen.findByText('Leche entera 1L')).toBeInTheDocument()
    await waitFor(() => expect(productRequests).toHaveLength(1))

    const [request] = productRequests

    expect(request.pathname.endsWith('/products/search/')).toBe(true)
    expect(request.searchParams.get('q')).toBe('leche')
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.has('sort')).toBe(false)
    expect(request.searchParams.has('order')).toBe(false)
  })

  it('FR-SALES-01: pide los lotes vendibles con product_id y has_stock=true', async () => {
    renderPosPage()

    await selectProduct()

    expect(await screen.findByText('Lote B-LEC-001')).toBeInTheDocument()
    await waitFor(() => expect(batchRequests).toHaveLength(1))

    const [request] = batchRequests

    expect(request.pathname.endsWith('/batches/')).toBe(true)
    expect(request.searchParams.get('product_id')).toBe('11')
    expect(request.searchParams.get('has_stock')).toBe('true')
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('100')
    expect(request.searchParams.get('sort')).toBe('expiration_date')
    expect(request.searchParams.get('order')).toBe('asc')

    const batchList = screen.getByRole('list', { name: 'Lotes con stock' })
    const batchRow = within(batchList).getByText('Lote B-LEC-001').closest('li')

    expect(batchRow).not.toBeNull()
    expect(within(batchRow as HTMLElement).getByText('5 disponibles')).toBeInTheDocument()
    expect(
      within(batchRow as HTMLElement).getByText(/Precio unitario:/),
    ).toHaveTextContent('250,00')
  })

  it('FR-SALES-02: agrega el lote con su precio y sin campo editable', async () => {
    renderPosPage()

    await selectProduct()
    const cart = await addBatchToSale()

    expect(within(cart).getByText('Leche entera 1L')).toBeInTheDocument()
    expect(within(cart).getByText('Lote B-LEC-001')).toBeInTheDocument()

    const price = within(cart).getByText(/Precio unitario:/)

    expect(price).toHaveTextContent('250,00')
    expect(price).toHaveTextContent('CUP')
    expect(within(cart).queryByRole('textbox', { name: /precio/i })).toBeNull()
    expect(
      within(cart).queryByRole('spinbutton', { name: /precio/i }),
    ).toBeNull()
  })

  it('FR-SALES-02: cambiar la cantidad no modifica el precio del lote', async () => {
    renderPosPage()

    await selectProduct()
    const cart = await addBatchToSale()

    await userEvent
      .setup()
      .click(
        within(cart).getByRole('button', {
          name: 'Agregar una unidad de Leche entera 1L',
        }),
      )

    expect(
      within(cart).getByLabelText('Cantidad de Leche entera 1L'),
    ).toHaveTextContent('2')
    expect(within(cart).getByText(/Precio unitario:/)).toHaveTextContent(
      '250,00',
    )
  })

  it('FR-SALES-03: calcula el subtotal de cada lote y el total con decimal.js', async () => {
    server.use(
      mswHttp.get(`${API}/batches/`, () =>
        HttpResponse.json({
          success: true,
          data: [
            batch({
              id: 31,
              batch_number: 'B-LEC-001',
              selling_price: '0.10',
            }),
            batch({
              id: 32,
              batch_number: 'B-LEC-002',
              selling_price: '19.99',
            }),
          ],
          pagination: pagination(2),
        }),
      ),
    )

    renderPosPage()

    await selectProduct()

    const cart = screen.getByRole('complementary', { name: 'Venta actual' })
    const user = userEvent.setup()

    await user.click(
      await screen.findByRole('button', {
        name: 'Agregar lote B-LEC-001 a la venta',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Agregar lote B-LEC-001 a la venta',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Agregar lote B-LEC-002 a la venta',
      }),
    )

    const firstLine = within(cart).getByText('Lote B-LEC-001').closest('li')

    expect(firstLine).not.toBeNull()
    expect(
      within(firstLine as HTMLElement).getByText(/Subtotal:/),
    ).toHaveTextContent('0,20')

    const footer = within(cart).getByText('Total').closest('footer')

    expect(footer).not.toBeNull()
    expect(footer as HTMLElement).toHaveTextContent('20,19')
  })

  it('FR-SALES-04: envía el payload exacto de POST /sales', async () => {
    renderPosPage()

    await selectProduct()

    const user = userEvent.setup()
    const addButton = await screen.findByRole('button', {
      name: 'Agregar lote B-LEC-001 a la venta',
    })

    await user.click(addButton)
    await user.click(
      screen.getByRole('button', {
        name: 'Agregar lote B-LEC-001 a la venta',
      }),
    )
    await user.selectOptions(screen.getByLabelText('Método de pago'), 'Card')
    await user.click(
      screen.getByRole('button', { name: 'Confirmar venta' }),
    )

    await waitFor(() => expect(saleRequests).toHaveLength(1))

    expect(saleRequests[0]).toEqual({
      customer_id: null,
      payment_method: 'Card',
      payment_status: 'Paid',
      items: [{ product_id: 11, quantity_sold: 2, unit_price: '250.00' }],
    })
  })

  it('FR-SALES-05: al confirmar navega al recibo de la venta creada', async () => {
    renderPosPage()

    await selectProduct()

    const user = userEvent.setup()
    const addButton = await screen.findByRole('button', {
      name: 'Agregar lote B-LEC-001 a la venta',
    })

    await user.click(addButton)
    await user.click(
      screen.getByRole('button', {
        name: 'Agregar lote B-LEC-001 a la venta',
      }),
    )

    const cartBeforeSale = screen.getByRole('complementary', {
      name: 'Venta actual',
    })
    const totalBeforeSale = within(cartBeforeSale)
      .getByText('Total')
      .closest('footer')

    expect(totalBeforeSale).not.toBeNull()
    expect(totalBeforeSale as HTMLElement).toHaveTextContent('500,00')

    await user.click(
      screen.getByRole('button', { name: 'Confirmar venta' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Recibo de la venta' }),
    ).toBeInTheDocument()
    expect(saleRequests).toHaveLength(1)
  })

  it('FR-SALES-04: muestra el error y conserva el carrito', async () => {
    server.use(
      mswHttp.post(
        `${API}/sales/`,
        () => new HttpResponse(null, { status: 400 }),
      ),
    )

    renderPosPage()

    await selectProduct()

    await userEvent
      .setup()
      .click(
        await screen.findByRole('button', {
          name: 'Agregar lote B-LEC-001 a la venta',
        }),
      )

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Confirmar venta' }))

    expect(
      await screen.findByText(
        'No se pudo completar la solicitud. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    const cart = screen.getByRole('complementary', { name: 'Venta actual' })

    expect(within(cart).getByText('Lote B-LEC-001')).toBeInTheDocument()
  })

  it('FR-SALES-09: no permite vender más unidades que el stock del lote', async () => {
    renderPosPage()

    await selectProduct()

    const user = userEvent.setup()
    const addButton = await screen.findByRole('button', {
      name: 'Agregar lote B-LEC-001 a la venta',
    })

    // The batch has 5 available units.
    for (let unit = 0; unit < 5; unit += 1) {
      await user.click(addButton)
    }

    expect(addButton).toBeDisabled()
    expect(addButton).toHaveTextContent('Sin stock')

    const cart = screen.getByRole('complementary', { name: 'Venta actual' })

    expect(
      within(cart).getByLabelText('Cantidad de Leche entera 1L'),
    ).toHaveTextContent('5')
    expect(
      within(cart).getByRole('button', {
        name: 'Agregar una unidad de Leche entera 1L',
      }),
    ).toBeDisabled()
    expect(
      within(cart).getByText('Máximo disponible en este lote: 5.'),
    ).toBeInTheDocument()
  })

  it('FR-SALES-09: muestra el error del backend cuando rechaza la venta por stock', async () => {
    server.use(
      mswHttp.post(`${API}/sales/`, () =>
        HttpResponse.json(
          {
            success: false,
            message:
              'Insufficient total stock for Product ID 11. Requested: 2, Available: 1.',
          },
          { status: 400 },
        ),
      ),
    )

    renderPosPage()

    await selectProduct()

    const user = userEvent.setup()

    await user.click(
      await screen.findByRole('button', {
        name: 'Agregar lote B-LEC-001 a la venta',
      }),
    )
    await user.click(
      screen.getByRole('button', {
        name: 'Agregar lote B-LEC-001 a la venta',
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Confirmar venta' }))

    expect(
      await screen.findByText(/Insufficient total stock for Product ID 11/),
    ).toBeInTheDocument()

    const cart = screen.getByRole('complementary', { name: 'Venta actual' })

    expect(within(cart).getByText('Lote B-LEC-001')).toBeInTheDocument()
  })

  it('FR-SALES-01: muestra el vacío cuando la búsqueda no devuelve productos', async () => {
    server.use(
      mswHttp.get(`${API}/products/search/`, () =>
        HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(0),
        }),
      ),
    )

    renderPosPage()

    fireEvent.change(searchInput(), { target: { value: 'inexistente' } })

    expect(
      await screen.findByText('No se encontraron productos activos.'),
    ).toBeInTheDocument()
  })

  it('FR-SALES-01: muestra el vacío cuando el producto no tiene lotes con stock', async () => {
    server.use(
      mswHttp.get(`${API}/batches/`, () =>
        HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(0),
        }),
      ),
    )

    renderPosPage()

    await selectProduct()

    expect(
      await screen.findByText(
        'No hay lotes con stock disponible para este producto.',
      ),
    ).toBeInTheDocument()
  })

  it('FR-SALES-01: muestra el error de búsqueda y reintenta', async () => {
    let calls = 0

    server.use(
      mswHttp.get(`${API}/products/search/`, () => {
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [product()],
          pagination: pagination(1),
        })
      }),
    )

    renderPosPage()

    fireEvent.change(searchInput(), { target: { value: 'leche' } })

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Leche entera 1L')).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('FR-SALES-01: muestra el error de lotes y reintenta', async () => {
    let calls = 0

    server.use(
      mswHttp.get(`${API}/batches/`, () => {
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [batch()],
          pagination: pagination(1),
        })
      }),
    )

    renderPosPage()

    await selectProduct()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Lote B-LEC-001')).toBeInTheDocument()
    expect(calls).toBe(2)
  })
})
