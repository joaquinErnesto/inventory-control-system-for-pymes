import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { MemoryRouter } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { PaginationMeta } from '../../../shared/types/api'
import type { UserDto } from '../types'
import { UsersPage } from './UsersPage'

const API = import.meta.env.VITE_API_BASE_URL

let userRequests: URL[] = []
let searchRequests: URL[] = []
let passwordRequests: Array<{ id: number; body: unknown }> = []

function user(overrides: Partial<UserDto> = {}): UserDto {
  return {
    id: 2,
    username: 'operador',
    role: 'employee',
    created_at: '2026-11-20T09:15:00',
    ...overrides,
  }
}

function pagination(
  page: number,
  limit: number,
  totalItems = 45,
): PaginationMeta {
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

const server = setupServer(
  mswHttp.get(`${API}/users/`, ({ request }) => {
    const url = new URL(request.url)
    userRequests.push(url)

    const skip = Number(url.searchParams.get('skip') ?? '0')
    const limit = Number(url.searchParams.get('limit') ?? '20')
    const page = Math.floor(skip / limit) + 1

    return HttpResponse.json({
      success: true,
      data: [user({ id: skip + 2 })],
      pagination: pagination(page, limit),
    })
  }),
  mswHttp.get(`${API}/users/search/`, ({ request }) => {
    const url = new URL(request.url)
    searchRequests.push(url)

    const skip = Number(url.searchParams.get('skip') ?? '0')
    const limit = Number(url.searchParams.get('limit') ?? '20')

    return HttpResponse.json({
      success: true,
      data: [user({ id: 99, username: 'buscado' })],
      pagination: pagination(Math.floor(skip / limit) + 1, limit, 1),
    })
  }),
  mswHttp.put(`${API}/users/:userId/password`, async ({ request, params }) => {
    passwordRequests.push({
      id: Number(params.userId),
      body: await request.json(),
    })

    return HttpResponse.json({
      success: true,
      message: 'Password updated successfully',
    })
  }),
)

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <UsersPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function currentTable() {
  return screen.getByRole('table', { name: 'Usuarios registrados' })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  userRequests = []
  searchRequests = []
  passwordRequests = []
})
afterAll(() => server.close())

describe('UsersPage', () => {
  it('FR-USR-01: consulta GET /users con paginación y orden del servidor', async () => {
    renderPage()

    await within(currentTable()).findByText('operador')
    await waitFor(() => expect(userRequests).toHaveLength(1))

    const [request] = userRequests

    expect(request.pathname.endsWith('/users/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('created_at')
    expect(request.searchParams.get('order')).toBe('desc')
    expect([...request.searchParams.keys()].sort()).toEqual([
      'limit',
      'order',
      'skip',
      'sort',
    ])

    expect(screen.getByText('45 usuarios registrados')).toBeInTheDocument()
  })

  it('FR-USR-01: no muestra columna de sesión (P1) y ofrece búsqueda (FR-USR-04)', async () => {
    renderPage()

    await within(currentTable()).findByText('operador')

    expect(
      screen.queryByRole('columnheader', { name: 'Sesión' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('searchbox', { name: 'Buscar usuarios' }),
    ).toBeInTheDocument()

    for (const header of ['Usuario', 'Rol', 'Creado', 'Acciones']) {
      expect(
        screen.getByRole('columnheader', { name: header }),
      ).toBeInTheDocument()
    }
  })

  it('FR-USR-04: busca con GET /users/search/?q= y limit 20, sin orden', async () => {
    const userEventSetup = userEvent.setup()
    renderPage()

    await within(currentTable()).findByText('operador')

    await userEventSetup.type(
      screen.getByRole('searchbox', { name: 'Buscar usuarios' }),
      'bus',
    )

    await waitFor(() => expect(searchRequests).toHaveLength(1))

    const [request] = searchRequests

    expect(request.pathname.endsWith('/users/search/')).toBe(true)
    expect(request.searchParams.get('q')).toBe('bus')
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.has('sort')).toBe(false)
    expect(request.searchParams.has('order')).toBe(false)

    expect(await within(currentTable()).findByText('buscado')).toBeInTheDocument()
    expect(screen.getByText('1 resultado')).toBeInTheDocument()
  })

  it('FR-USR-04: deshabilita el orden mientras hay una búsqueda', async () => {
    const userEventSetup = userEvent.setup()
    renderPage()

    await within(currentTable()).findByText('operador')

    await userEventSetup.type(
      screen.getByRole('searchbox', { name: 'Buscar usuarios' }),
      'bus',
    )

    await within(currentTable()).findByText('buscado')

    expect(
      screen.queryByRole('button', { name: 'Usuario' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Creado' }),
    ).not.toBeInTheDocument()
  })

  it('FR-USR-04: limpiar la búsqueda restaura la lista paginada', async () => {
    const userEventSetup = userEvent.setup()
    renderPage()

    await within(currentTable()).findByText('operador')

    await userEventSetup.type(
      screen.getByRole('searchbox', { name: 'Buscar usuarios' }),
      'bus',
    )
    await within(currentTable()).findByText('buscado')

    await userEventSetup.click(
      screen.getByRole('button', { name: 'Limpiar búsqueda' }),
    )

    expect(
      await within(currentTable()).findByText('operador'),
    ).toBeInTheDocument()
    expect(searchRequests).toHaveLength(1)
  })

  it('FR-USR-04: muestra el vacío cuando la búsqueda no tiene resultados', async () => {
    const userEventSetup = userEvent.setup()

    server.use(
      mswHttp.get(`${API}/users/search/`, ({ request }) => {
        searchRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(1, 20, 0),
        })
      }),
    )

    renderPage()

    await within(currentTable()).findByText('operador')

    await userEventSetup.type(
      screen.getByRole('searchbox', { name: 'Buscar usuarios' }),
      'nadiedebeusarestenombre',
    )

    expect(
      await screen.findByText('No se encontraron usuarios.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Ver todos los usuarios' }),
    ).toBeInTheDocument()
  })

  it('FR-USR-01: solo ordena por usuario y fecha de creación', async () => {
    const userEventSetup = userEvent.setup()
    renderPage()

    await within(currentTable()).findByText('operador')

    expect(
      screen.queryByRole('button', { name: 'Rol' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Acciones' }),
    ).not.toBeInTheDocument()

    await userEventSetup.click(screen.getByRole('button', { name: 'Usuario' }))
    await waitFor(() => expect(userRequests).toHaveLength(2))

    expect(userRequests[1].searchParams.get('sort')).toBe('username')
    expect(userRequests[1].searchParams.get('order')).toBe('asc')
    expect(userRequests[1].searchParams.get('skip')).toBe('0')
  })

  it('FR-USR-01: pagina en el servidor', async () => {
    const userEventSetup = userEvent.setup()
    renderPage()

    await within(currentTable()).findByText('operador')

    await userEventSetup.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(userRequests).toHaveLength(2))

    expect(userRequests[1].searchParams.get('skip')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()
  })

  it('FR-USR-03: cambia la contraseña con PUT /users/{id}/password', async () => {
    const userEventSetup = userEvent.setup()
    renderPage()

    const table = currentTable()

    await within(table).findByText('operador')
    await userEventSetup.click(
      within(table).getByRole('button', {
        name: 'Cambiar contraseña de operador',
      }),
    )

    const dialog = screen.getByRole('dialog')
    const passwordInput = within(dialog).getByLabelText('Nueva contraseña')
    const confirmInput = within(dialog).getByLabelText('Repite la contraseña')

    await userEventSetup.type(passwordInput, 'nuevaClave1')
    await userEventSetup.type(confirmInput, 'nuevaClave1')
    await userEventSetup.click(
      within(dialog).getByRole('button', { name: 'Cambiar contraseña' }),
    )

    await waitFor(() => expect(passwordRequests).toHaveLength(1))
    expect(passwordRequests[0]).toEqual({
      id: 2,
      body: { password: 'nuevaClave1' },
    })

    expect(
      await screen.findByText('Contraseña actualizada.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('FR-USR-03: no envía nada si las contraseñas no coinciden', async () => {
    const userEventSetup = userEvent.setup()
    renderPage()

    const table = currentTable()

    await within(table).findByText('operador')
    await userEventSetup.click(
      within(table).getByRole('button', {
        name: 'Cambiar contraseña de operador',
      }),
    )

    const dialog = screen.getByRole('dialog')

    await userEventSetup.type(
      within(dialog).getByLabelText('Nueva contraseña'),
      'nuevaClave1',
    )
    await userEventSetup.type(
      within(dialog).getByLabelText('Repite la contraseña'),
      'otraClave1',
    )
    await userEventSetup.click(
      within(dialog).getByRole('button', { name: 'Cambiar contraseña' }),
    )

    expect(
      await within(dialog).findByText('Las contraseñas no coinciden.'),
    ).toBeInTheDocument()
    expect(passwordRequests).toHaveLength(0)
  })

  it('FR-USR-01: muestra el vacío real cuando no hay usuarios', async () => {
    server.use(
      mswHttp.get(`${API}/users/`, ({ request }) => {
        userRequests.push(new URL(request.url))

        return HttpResponse.json({
          success: true,
          data: [],
          pagination: pagination(1, 20, 0),
        })
      }),
    )

    renderPage()

    expect(
      await screen.findByText('No hay usuarios registrados.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Crear el primer usuario' }),
    ).toHaveAttribute('href', '/users/new')
  })

  it('FR-USR-01: muestra el error real y permite reintentar', async () => {
    const userEventSetup = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/users/`, ({ request }) => {
        userRequests.push(new URL(request.url))
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [user()],
          pagination: pagination(1, 20, 1),
        })
      }),
    )

    renderPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await userEventSetup.click(
      screen.getByRole('button', { name: 'Reintentar' }),
    )

    expect(
      await within(currentTable()).findByText('operador'),
    ).toBeInTheDocument()
  })
})
