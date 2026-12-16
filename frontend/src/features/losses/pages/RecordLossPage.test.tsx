import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { PaginationMeta } from '../../../shared/types/api'
import type {
  LossBatchDto,
  LossPayload,
  LossProductDto,
} from '../types'
import { RecordLossPage } from './RecordLossPage'

const API = import.meta.env.VITE_API_BASE_URL

let productRequests: URL[] = []
let batchRequests: URL[] = []
let lossRequests: LossPayload[] = []

function product(overrides: Partial<LossProductDto> = {}): LossProductDto {
  return {
    id: 11,
    name: 'Leche entera 1L',
    sku_or_barcode: 'SKU-LEC-01',
    unit_of_measure: 'Units',
    ...overrides,
  }
}

function batch(overrides: Partial<LossBatchDto> = {}): LossBatchDto {
  return {
    id: 31,
    product_id: 11,
    batch_number: 'B-LEC-001',
    current_quantity: 5,
    expiration_date: '2026-12-18',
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

const server = setupServer(
  mswHttp.get(`${API}/products/search/`, ({ request }) => {
    productRequests.push(new URL(request.url))

    return HttpResponse.json({
      success: true,
      data: [product()],
      pagination: pagination(1),
    })
  }),
  mswHttp.get(`${API}/batches/`, ({ request }) => {
    batchRequests.push(new URL(request.url))

    return HttpResponse.json({
      success: true,
      data: [batch()],
      pagination: pagination(1),
    })
  }),
  mswHttp.post(`${API}/losses/`, async ({ request }) => {
    const payload = (await request.json()) as LossPayload
    lossRequests.push(payload)

    return HttpResponse.json(
      {
        success: true,
        message: 'Loss registered successfully',
        data: {
          id: 7,
          batch_id: payload.batch_id,
          user_id: 2,
          quantity_lost: payload.quantity_lost,
          reason: payload.reason,
          notes: payload.notes,
          logged_at: '2026-12-11T10:00:00',
          product_name: 'Leche entera 1L',
          batch_number: 'B-LEC-001',
          username: 'admin_test',
        },
      },
      { status: 201 },
    )
  }),
)

function renderRecordLossPage(initialEntry = '/losses/new') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  const router = createMemoryRouter(
    [
      { path: '/losses/new', element: <RecordLossPage /> },
      { path: '/losses', element: <h1>Lista de pérdidas</h1> },
    ],
    { initialEntries: [initialEntry] },
  )

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

async function selectProductAndBatch() {
  const user = userEvent.setup()

  await user.type(screen.getByLabelText('Buscar producto'), 'leche')

  await user.click(
    await screen.findByRole('button', { name: 'Seleccionar Leche entera 1L' }),
  )

  await user.click(
    await screen.findByRole('button', { name: 'Seleccionar lote B-LEC-001' }),
  )

  return user
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  productRequests = []
  batchRequests = []
  lossRequests = []
})
afterAll(() => server.close())

describe('RecordLossPage', () => {
  it('FR-LOSS-02: busca productos y carga los lotes del producto elegido', async () => {
    renderRecordLossPage()

    const user = userEvent.setup()

    await user.type(screen.getByLabelText('Buscar producto'), 'leche')

    await screen.findByRole('button', { name: 'Seleccionar Leche entera 1L' })
    await waitFor(() => expect(productRequests.length).toBeGreaterThan(0))

    const search = productRequests.at(-1) as URL

    expect(search.pathname.endsWith('/products/search/')).toBe(true)
    expect(search.searchParams.get('q')).toBe('leche')
    expect(search.searchParams.get('limit')).toBe('20')

    await user.click(
      screen.getByRole('button', { name: 'Seleccionar Leche entera 1L' }),
    )

    expect(
      await screen.findByText('Lote B-LEC-001'),
    ).toBeInTheDocument()

    await waitFor(() => expect(batchRequests).toHaveLength(1))

    const batches = batchRequests[0]

    expect(batches.pathname.endsWith('/batches/')).toBe(true)
    expect(batches.searchParams.get('product_id')).toBe('11')
    expect(batches.searchParams.get('has_stock')).toBe('true')
    expect(batches.searchParams.get('sort')).toBe('expiration_date')
    expect(batches.searchParams.get('order')).toBe('asc')
    expect(batches.searchParams.get('limit')).toBe('100')
  })

  it('FR-LOSS-02: envía el payload exacto de POST /losses y vuelve a la lista', async () => {
    renderRecordLossPage()

    const user = await selectProductAndBatch()

    await user.type(screen.getByLabelText('Cantidad perdida'), '2')
    await user.selectOptions(screen.getByLabelText('Motivo'), 'Damaged')
    await user.type(
      screen.getByLabelText('Notas'),
      'Dañado en transporte',
    )

    await user.click(screen.getByRole('button', { name: 'Registrar pérdida' }))

    await waitFor(() => expect(lossRequests).toHaveLength(1))

    expect(lossRequests[0]).toEqual({
      batch_id: 31,
      quantity_lost: 2,
      reason: 'Damaged',
      notes: 'Dañado en transporte',
    })

    expect(
      await screen.findByRole('heading', { name: 'Lista de pérdidas' }),
    ).toBeInTheDocument()
  })

  it('FR-LOSS-03: el motivo solo ofrece los cuatro valores del backend', async () => {
    renderRecordLossPage()

    const reason = screen.getByLabelText('Motivo')
    const options = within(reason).getAllByRole('option')

    expect(options.map((option) => option.textContent)).toEqual([
      'Selecciona un motivo',
      'Vencido',
      'Dañado',
      'Robo',
      'Otro',
    ])

    expect(within(reason).getByRole('option', { name: 'Vencido' })).toHaveValue(
      'Expired',
    )
    expect(within(reason).getByRole('option', { name: 'Robo' })).toHaveValue(
      'Theft',
    )
  })

  it('FR-LOSS-04: no permite una cantidad mayor que el stock del lote', async () => {
    renderRecordLossPage()

    const user = await selectProductAndBatch()

    await user.type(screen.getByLabelText('Cantidad perdida'), '6')

    expect(
      await screen.findByText(/supera las 5 unidades disponibles/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Registrar pérdida' }),
    ).toBeDisabled()
    expect(lossRequests).toHaveLength(0)
  })

  it('FR-LOSS-04: muestra el error del backend cuando rechaza el registro', async () => {
    server.use(
      mswHttp.post(`${API}/losses/`, () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Insufficient stock to log this loss.',
          },
          { status: 400 },
        ),
      ),
    )

    renderRecordLossPage()

    const user = await selectProductAndBatch()

    await user.type(screen.getByLabelText('Cantidad perdida'), '2')
    await user.selectOptions(screen.getByLabelText('Motivo'), 'Expired')
    await user.click(screen.getByRole('button', { name: 'Registrar pérdida' }))

    expect(
      await screen.findByText(
        'No hay stock suficiente en este lote para registrar la pérdida.',
      ),
    ).toBeInTheDocument()

    // The form stays mounted with the chosen batch.
    expect(screen.getByText('Lote B-LEC-001 · 5 unidades disponibles.')).toBeInTheDocument()
  })

  it('FR-LOSS-02: valida lote, cantidad y motivo antes de enviar', async () => {
    renderRecordLossPage()

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Registrar pérdida' }))

    expect(await screen.findByText('Selecciona un lote.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa la cantidad perdida.')).toBeInTheDocument()
    expect(screen.getByText('Selecciona el motivo.')).toBeInTheDocument()
    expect(lossRequests).toHaveLength(0)
  })

  it('FR-REP-03: precarga producto y lote desde próximos a vencer y registra la pérdida', async () => {
    renderRecordLossPage(
      '/losses/new?batch_id=31&product_id=11&product_name=Leche+entera+1L',
    )

    expect(
      await screen.findByText('Leche entera 1L'),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('button', {
        name: 'Lote seleccionado B-LEC-001',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Lote B-LEC-001 · 5 unidades disponibles.'),
    ).toBeInTheDocument()

    await waitFor(() => expect(batchRequests).toHaveLength(1))
    expect(batchRequests[0].searchParams.get('product_id')).toBe('11')
    expect(productRequests).toHaveLength(0)

    const user = userEvent.setup()

    await user.type(screen.getByLabelText('Cantidad perdida'), '2')
    await user.selectOptions(screen.getByLabelText('Motivo'), 'Expired')
    await user.click(screen.getByRole('button', { name: 'Registrar pérdida' }))

    await waitFor(() => expect(lossRequests).toHaveLength(1))
    expect(lossRequests[0]).toEqual({
      batch_id: 31,
      quantity_lost: 2,
      reason: 'Expired',
      notes: null,
    })
  })

  it('FR-REP-03: ignora parámetros de precarga inválidos y no consulta lotes', async () => {
    renderRecordLossPage(
      '/losses/new?batch_id=abc&product_id=0&product_name=Leche+entera+1L',
    )

    expect(
      screen.getByText('Sin producto seleccionado'),
    ).toBeInTheDocument()
    expect(batchRequests).toHaveLength(0)
    expect(productRequests).toHaveLength(0)
  })
})
