import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { BatchPickerDto } from '../types'
import { BatchAuditPickerPage } from './BatchAuditPickerPage'

const API = import.meta.env.VITE_API_BASE_URL

let batchRequests: URL[] = []

function batch(overrides: Partial<BatchPickerDto> = {}): BatchPickerDto {
  return {
    id: 7,
    batch_number: 'B-LEC-001',
    current_quantity: 14,
    expiration_date: '2026-12-31',
    received_date: '2026-12-01T09:00:00',
    ...overrides,
  }
}

const server = setupServer(
  mswHttp.get(`${API}/batches/`, ({ request }) => {
    batchRequests.push(new URL(request.url))

    return HttpResponse.json({
      success: true,
      data: [batch(), batch({ id: 8, batch_number: null })],
      pagination: {
        page: 1,
        page_size: 20,
        total_items: 2,
        total_pages: 1,
        has_next: false,
        has_previous: false,
      },
    })
  }),
)

function renderPicker() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <BatchAuditPickerPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  batchRequests = []
})
afterAll(() => server.close())

describe('BatchAuditPickerPage', () => {
  it('FR-REP-07: lista los lotes reales y enlaza su auditoría', async () => {
    renderPicker()

    const table = screen.getByRole('table', { name: 'Lotes para auditar' })

    expect(await within(table).findByText('B-LEC-001')).toBeInTheDocument()
    expect(within(table).getByText('#8')).toBeInTheDocument()
    expect(
      within(table).getByRole('link', {
        name: 'Ver auditoría del lote B-LEC-001',
      }),
    ).toHaveAttribute('href', '/reports/batch-audit/7')
  })

  it('FR-REP-07: pide la primera página al servidor con el orden soportado', async () => {
    renderPicker()

    await screen.findByText('B-LEC-001')

    await waitFor(() => expect(batchRequests).toHaveLength(1))
    expect(batchRequests[0].searchParams.get('skip')).toBe('0')
    expect(batchRequests[0].searchParams.get('limit')).toBe('20')
    expect(batchRequests[0].searchParams.get('sort')).toBe('received_date')
    expect(batchRequests[0].searchParams.get('order')).toBe('desc')
  })

  it('FR-REP-07: muestra el vacío real cuando no hay lotes', async () => {
    server.use(
      mswHttp.get(`${API}/batches/`, () =>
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

    renderPicker()

    expect(
      await screen.findByText('No hay lotes registrados.'),
    ).toBeInTheDocument()
  })
})
