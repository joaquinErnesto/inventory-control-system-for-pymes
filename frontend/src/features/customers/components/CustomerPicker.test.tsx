import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useState } from 'react'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { CustomerDto, CustomerPayload, CustomerSummary } from '../types'
import { CustomerPicker } from './CustomerPicker'

const API = import.meta.env.VITE_API_BASE_URL

let searchRequests: URL[] = []
let postRequests: CustomerPayload[] = []

function customer(overrides: Partial<CustomerDto> = {}): CustomerDto {
  return {
    id: 12,
    name: 'Juan Pérez',
    identification_number: '90010100123',
    phone: '+53 555-2001',
    email: 'juan.perez@example.com',
    address: 'Baracoa, Guantánamo',
    created_at: '2026-11-18T09:30:00',
    purchase_count: 0,
    last_purchase_at: null,
    total_purchased: '0.00',
    ...overrides,
  }
}

const server = setupServer(
  mswHttp.get(`${API}/customers/search/`, ({ request }) => {
    const url = new URL(request.url)
    searchRequests.push(url)

    return HttpResponse.json({
      success: true,
      data: [customer()],
      pagination: {
        page: 1,
        page_size: 50,
        total_items: 1,
        total_pages: 1,
        has_next: false,
        has_previous: false,
      },
    })
  }),
  mswHttp.post(`${API}/customers/`, async ({ request }) => {
    postRequests.push((await request.json()) as CustomerPayload)

    return HttpResponse.json(
      {
        success: true,
        message: 'Customer created successfully',
        data: customer({ id: 40, name: 'Cliente de paso' }),
      },
      { status: 201 },
    )
  }),
)

function Harness({ canCreate = true }: { canCreate?: boolean }) {
  const [selected, setSelected] = useState<CustomerSummary | null>(null)

  return (
    <div>
      <CustomerPicker
        value={selected}
        onChange={setSelected}
        canCreate={canCreate}
      />
      <p data-testid="selected-customer">
        {selected ? selected.name : 'sin cliente'}
      </p>
    </div>
  )
}

function renderPicker(canCreate = true) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <Harness canCreate={canCreate} />
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  searchRequests = []
  postRequests = []
})
afterAll(() => server.close())

describe('CustomerPicker', () => {
  it('FR-CUST-02: reutiliza GET /customers/search/?q= con el tope de 50', async () => {
    const user = userEvent.setup()
    renderPicker()

    await user.type(screen.getByLabelText('Buscar cliente'), 'juan')

    expect(
      await screen.findByRole('button', { name: 'Seleccionar Juan Pérez' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(searchRequests).toHaveLength(1))

    const [request] = searchRequests

    expect(request.pathname.endsWith('/customers/search/')).toBe(true)
    expect(request.searchParams.get('q')).toBe('juan')
    expect(request.searchParams.get('limit')).toBe('50')
    expect(request.searchParams.get('skip')).toBe('0')

    await user.click(
      screen.getByRole('button', { name: 'Seleccionar Juan Pérez' }),
    )

    expect(screen.getByTestId('selected-customer')).toHaveTextContent(
      'Juan Pérez',
    )
    expect(
      screen.getByRole('button', { name: 'Seleccionado Juan Pérez' }),
    ).toBeDisabled()
  })

  it('FR-CUST-02: crea un cliente ocasional sin salir del flujo', async () => {
    const user = userEvent.setup()
    renderPicker()

    await user.click(
      screen.getByRole('button', { name: 'Nuevo cliente ocasional' }),
    )

    await user.type(screen.getByLabelText('Nombre del cliente'), 'Cliente de paso')
    await user.type(screen.getByLabelText('Identificación'), 'CI-4040')
    await user.type(screen.getByLabelText('Teléfono'), '+53 555-4040')
    await user.click(
      screen.getByRole('button', { name: 'Crear y asignar' }),
    )

    await waitFor(() => expect(postRequests).toHaveLength(1))
    expect(postRequests[0]).toEqual({
      name: 'Cliente de paso',
      identification_number: 'CI-4040',
      phone: '+53 555-4040',
      email: null,
      address: null,
    })
    await waitFor(() =>
      expect(
        screen.queryByRole('form', { name: 'Nuevo cliente ocasional' }),
      ).not.toBeInTheDocument(),
    )
    expect(screen.getByTestId('selected-customer')).toHaveTextContent(
      'Cliente de paso',
    )
  })

  it('FR-CUST-02: los empleados pueden buscar pero no crear clientes', () => {
    renderPicker(false)

    expect(screen.getByLabelText('Buscar cliente')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Nuevo cliente ocasional' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('Solo un administrador puede registrar clientes nuevos.'),
    ).toBeInTheDocument()
  })

  it('FR-CUST-02: traduce la identificación duplicada y mantiene el formulario', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.post(`${API}/customers/`, () =>
        HttpResponse.json(
          {
            success: false,
            message:
              'A customer with this identification number already exists.',
          },
          { status: 400 },
        ),
      ),
    )

    renderPicker()

    await user.click(
      screen.getByRole('button', { name: 'Nuevo cliente ocasional' }),
    )
    await user.type(
      screen.getByLabelText('Nombre del cliente'),
      'Cliente Duplicado',
    )
    await user.type(screen.getByLabelText('Identificación'), 'CI-4040')
    await user.click(
      screen.getByRole('button', { name: 'Crear y asignar' }),
    )

    expect(
      await screen.findByText('Ya existe un cliente con esa identificación.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('form', { name: 'Nuevo cliente ocasional' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('selected-customer')).toHaveTextContent(
      'sin cliente',
    )
  })
})
