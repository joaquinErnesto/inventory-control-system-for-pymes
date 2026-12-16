import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { queryKeys, type SortedListParams } from '../../../shared/api/queryKeys'
import { paths } from '../../../shared/constants/navigation'
import { formatMoney } from '../../../shared/lib/money'
import type { InventoryBatchDto } from '../types'
import { ReceiveInventoryPage } from './ReceiveInventoryPage'

const API = import.meta.env.VITE_API_BASE_URL

type PostRequest = { pathname: string; body: unknown }

let productSearchRequests: URL[] = []
let supplierSearchRequests: URL[] = []
let postRequests: PostRequest[] = []

const searchPagination = {
  page: 1,
  page_size: 20,
  total_items: 1,
  total_pages: 1,
  has_next: false,
  has_previous: false,
}

const productsResponse = {
  success: true,
  data: [
    {
      id: 11,
      name: 'Leche entera 1L',
      sku_or_barcode: 'FOOD-MILK-001',
      unit_of_measure: 'Liters',
    },
  ],
  pagination: searchPagination,
}

const suppliersResponse = {
  success: true,
  data: [
    {
      id: 4,
      name: 'Distribuidora Oriente',
      contact_person: 'Marta Sánchez',
      phone: '+53 21 64 2210',
    },
  ],
  pagination: searchPagination,
}

function createdBatch(): InventoryBatchDto {
  return {
    id: 77,
    product_id: 11,
    supplier_id: 4,
    batch_number: 'B-LEC-002',
    initial_quantity: 60,
    current_quantity: 60,
    cost_price: '180.00',
    selling_price: '250.00',
    expiration_date: '2026-12-18',
    notes: 'Factura 0042',
    created_by_user_id: 1,
    received_date: '2026-12-10T09:30:00',
    product_name: 'Leche entera 1L',
    supplier_name: 'Distribuidora Oriente',
  }
}

const server = setupServer(
  mswHttp.get(`${API}/products/search/`, ({ request }) => {
    productSearchRequests.push(new URL(request.url))

    return HttpResponse.json(productsResponse)
  }),
  mswHttp.get(`${API}/suppliers/search/`, ({ request }) => {
    supplierSearchRequests.push(new URL(request.url))

    return HttpResponse.json(suppliersResponse)
  }),
  mswHttp.post(`${API}/batches/`, async ({ request }) => {
    postRequests.push({
      pathname: new URL(request.url).pathname,
      body: await request.json(),
    })

    return HttpResponse.json(
      {
        success: true,
        message: 'Inventory batch created successfully',
        data: createdBatch(),
      },
      { status: 201 },
    )
  }),
)

function renderPage(client?: QueryClient) {
  const queryClient =
    client ??
    new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[paths.receive]}>
        <Routes>
          <Route path={paths.receive} element={<ReceiveInventoryPage />} />
          <Route
            path={paths.batchDetail}
            element={<p>Detalle del lote</p>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

  return queryClient
}

async function selectProduct() {
  fireEvent.change(
    screen.getByRole('searchbox', { name: 'Buscar producto' }),
    { target: { value: 'leche' } },
  )

  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Seleccionar Leche entera 1L',
    }),
  )
}

async function selectSupplier() {
  fireEvent.change(
    screen.getByRole('searchbox', { name: 'Buscar proveedor' }),
    { target: { value: 'distribuidora' } },
  )

  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Seleccionar Distribuidora Oriente',
    }),
  )
}

function fillRequiredFields() {  fireEvent.change(screen.getByLabelText('Cantidad inicial'), {
    target: { value: '60' },
  })
  fireEvent.change(screen.getByLabelText('Costo unitario (CUP)'), {
    target: { value: '180.00' },
  })
  fireEvent.change(screen.getByLabelText('Precio de venta (CUP)'), {
    target: { value: '250.00' },
  })
}

function moneyLabel(value: string): string {
  // Intl separates amount and currency with a non-breaking space, which the
  // Testing Library normalizer turns into a regular one.
  return formatMoney(value).replace(/\s/g, ' ')
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  productSearchRequests = []
  supplierSearchRequests = []
  postRequests = []
})
afterAll(() => server.close())

describe('ReceiveInventoryPage', () => {
  it('FR-INV-03: busca producto y proveedor, y registra el lote con el contrato', async () => {
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Recibir inventario' }),
    ).toBeInTheDocument()

    await selectProduct()
    await selectSupplier()

    fireEvent.change(screen.getByLabelText('Número de lote'), {
      target: { value: 'B-LEC-002' },
    })
    fillRequiredFields()
    fireEvent.change(screen.getByLabelText('Fecha de vencimiento'), {
      target: { value: '2026-12-18' },
    })
    fireEvent.change(screen.getByLabelText('Notas de recepción'), {
      target: { value: 'Factura 0042' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Registrar entrada' }))

    await waitFor(() => expect(postRequests).toHaveLength(1))

    expect(postRequests[0].pathname.endsWith('/batches/')).toBe(true)
    expect(postRequests[0].body).toEqual({
      product_id: 11,
      supplier_id: 4,
      batch_number: 'B-LEC-002',
      initial_quantity: 60,
      cost_price: '180.00',
      selling_price: '250.00',
      expiration_date: '2026-12-18',
      notes: 'Factura 0042',
    })

    expect(productSearchRequests[0].pathname.endsWith('/products/search/')).toBe(
      true,
    )
    expect(productSearchRequests[0].searchParams.get('q')).toBe('leche')
    expect(productSearchRequests[0].searchParams.get('skip')).toBe('0')
    expect(productSearchRequests[0].searchParams.get('limit')).toBe('20')

    expect(
      supplierSearchRequests[0].pathname.endsWith('/suppliers/search/'),
    ).toBe(true)
    expect(supplierSearchRequests[0].searchParams.get('q')).toBe(
      'distribuidora',
    )

    expect(
      await screen.findByText('Detalle del lote'),
    ).toBeInTheDocument()
  })

  it('FR-INV-05: invalida lotes, productos, movimientos y reportes y abre el detalle', async () => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    const params: SortedListParams = {
      skip: 0,
      limit: 20,
      sort: 'received_date',
      order: 'desc',
    }
    const keys = {
      batches: queryKeys.batches.list(params),
      products: queryKeys.products.list(params),
      movements: queryKeys.movements.list(params),
      reports: queryKeys.reports.lowStock(),
    }

    for (const key of Object.values(keys)) {
      queryClient.setQueryData(key, { seeded: true })
    }

    renderPage(queryClient)

    expect(
      await screen.findByRole('heading', { name: 'Recibir inventario' }),
    ).toBeInTheDocument()

    await selectProduct()
    fillRequiredFields()

    fireEvent.click(screen.getByRole('button', { name: 'Registrar entrada' }))

    expect(await screen.findByText('Detalle del lote')).toBeInTheDocument()
    await waitFor(() => {
      for (const key of Object.values(keys)) {
        expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
      }
    })
  })

  it('FR-INV-04: calcula el resumen desde el formulario y se actualiza al escribir', async () => {
    renderPage()

    const summary = await screen.findByRole('region', {
      name: 'Resumen de la entrada',
    })

    fireEvent.change(screen.getByLabelText('Cantidad inicial'), {
      target: { value: '60' },
    })
    fireEvent.change(screen.getByLabelText('Costo unitario (CUP)'), {
      target: { value: '180.00' },
    })
    fireEvent.change(screen.getByLabelText('Precio de venta (CUP)'), {
      target: { value: '250.00' },
    })

    expect(within(summary).getByText('60')).toBeInTheDocument()
    expect(within(summary).getByText(moneyLabel('180.00'))).toBeInTheDocument()
    expect(
      within(summary).getByText(moneyLabel('10800.00')),
    ).toBeInTheDocument()
    expect(within(summary).getByText(moneyLabel('70.00'))).toBeInTheDocument()
    expect(within(summary).getByText('28,0 %')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Cantidad inicial'), {
      target: { value: '10' },
    })

    expect(
      within(summary).getByText(moneyLabel('1800.00')),
    ).toBeInTheDocument()
    expect(
      within(summary).queryByText(moneyLabel('10800.00')),
    ).not.toBeInTheDocument()
  })

  it('FR-INV-03: no registra sin producto y no llama al backend', async () => {
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Recibir inventario' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Registrar entrada' }))

    expect(await screen.findByText('Selecciona un producto.')).toBeInTheDocument()
    expect(postRequests).toHaveLength(0)
  })

  it('FR-INV-03: muestra el 403 real del backend', async () => {
    server.use(
      mswHttp.post(`${API}/batches/`, () =>
        HttpResponse.json(
          { detail: 'Administrator privileges required.' },
          { status: 403 },
        ),
      ),
    )

    renderPage()

    await selectProduct()
    fillRequiredFields()

    fireEvent.click(screen.getByRole('button', { name: 'Registrar entrada' }))

    expect(
      await screen.findByText('No tienes permisos para esta acción.'),
    ).toBeInTheDocument()
  })

  it('FR-INV-03: muestra el error real cuando el producto ya no existe', async () => {
    server.use(
      mswHttp.post(`${API}/batches/`, () =>
        HttpResponse.json(
          { detail: 'Product with ID 11 does not exist.' },
          { status: 400 },
        ),
      ),
    )

    renderPage()

    await selectProduct()
    fillRequiredFields()

    fireEvent.click(screen.getByRole('button', { name: 'Registrar entrada' }))

    expect(
      await screen.findByText('El producto seleccionado ya no existe.'),
    ).toBeInTheDocument()
  })
})
