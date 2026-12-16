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
import type { CategoryDto, CategoryPayload } from '../types'
import { CategoriesPage } from './CategoriesPage'

const API = import.meta.env.VITE_API_BASE_URL

let listRequests: URL[] = []
let postRequests: CategoryPayload[] = []
let putRequests: Array<{ id: number; payload: CategoryPayload }> = []
let deleteRequests: number[] = []

function category(overrides: Partial<CategoryDto> = {}): CategoryDto {
  return {
    id: 3,
    name: 'Despensa',
    description: 'Arroz, aceite y conservas.',
    product_count: 12,
    ...overrides,
  }
}

function categoriesResolver({ request }: { request: Request }) {
  const url = new URL(request.url)
  listRequests.push(url)

  const skip = Number(url.searchParams.get('skip') ?? '0')
  const limit = Number(url.searchParams.get('limit') ?? '20')
  const page = Math.floor(skip / limit) + 1
  const totalItems = 45
  const totalPages = Math.ceil(totalItems / limit)

  return HttpResponse.json({
    success: true,
    data: [
      category({ id: skip + 1 }),
      category({
        id: skip + 2,
        name: 'Lácteos',
        description: 'Leche, yogur y quesos.',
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
  mswHttp.get(`${API}/categories/`, categoriesResolver),
  mswHttp.post(`${API}/categories/`, async ({ request }) => {
    postRequests.push((await request.json()) as CategoryPayload)

    return HttpResponse.json(
      { success: true, message: 'Category created successfully', data: category() },
      { status: 201 },
    )
  }),
  mswHttp.put(`${API}/categories/:id`, async ({ request, params }) => {
    putRequests.push({
      id: Number(params.id),
      payload: (await request.json()) as CategoryPayload,
    })

    return HttpResponse.json({
      success: true,
      message: 'Category updated successfully',
      data: category({ id: Number(params.id) }),
    })
  }),
  mswHttp.delete(`${API}/categories/:id`, ({ params }) => {
    deleteRequests.push(Number(params.id))

    return HttpResponse.json({
      success: true,
      message: 'Category deleted successfully',
    })
  }),
)

function renderCategoriesPage(role: UserRole = 'admin') {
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
          <CategoriesPage />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  listRequests = []
  postRequests = []
  putRequests = []
  deleteRequests = []
})
afterAll(() => server.close())

describe('CategoriesPage', () => {
  it('FR-CAT-01: consulta GET /categories con skip, limit, sort y order', async () => {
    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()
    await waitFor(() => expect(listRequests).toHaveLength(1))

    const [request] = listRequests

    expect(request.pathname.endsWith('/categories/')).toBe(true)
    expect(request.searchParams.get('skip')).toBe('0')
    expect(request.searchParams.get('limit')).toBe('20')
    expect(request.searchParams.get('sort')).toBe('name')
    expect(request.searchParams.get('order')).toBe('asc')
  })

  it('FR-CAT-02: el contador usa pagination.total_items, no la cantidad de filas', async () => {
    renderCategoriesPage()

    expect(await screen.findByText('45 categorías registradas')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–20 de 45')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('FR-CAT-02: pagina con skip del servidor y reinicia el orden', async () => {
    const user = userEvent.setup()
    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()
    await waitFor(() => expect(listRequests).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Página 2' }))
    await waitFor(() => expect(listRequests).toHaveLength(2))

    expect(listRequests[1].searchParams.get('skip')).toBe('20')
    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Categoría' }))
    await waitFor(() => expect(listRequests).toHaveLength(3))

    expect(listRequests[2].searchParams.get('skip')).toBe('0')
    expect(listRequests[2].searchParams.get('sort')).toBe('name')
    expect(listRequests[2].searchParams.get('order')).toBe('desc')
  })

  it('FR-CAT-03: la columna Productos muestra el product_count real', async () => {
    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()

    const table = screen.getByRole('table')
    const headers = within(table).getAllByRole('columnheader')
    const productsIndex = headers.findIndex(
      (header) => header.textContent === 'Productos',
    )
    const firstRow = within(table).getAllByRole('row')[1]
    const cells = within(firstRow).getAllByRole('cell')

    expect(productsIndex).toBeGreaterThan(-1)
    expect(cells[productsIndex]).toHaveTextContent('12')
  })

  it('FR-CAT-01: los administradores ven crear, editar y eliminar', async () => {
    renderCategoriesPage('admin')

    expect(await screen.findByText('Despensa')).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Nueva categoría' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Editar Despensa' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Eliminar Despensa' }),
    ).toBeInTheDocument()
  })

  it('FR-CAT-01: los empleados solo pueden consultar', async () => {
    renderCategoriesPage('employee')

    expect(await screen.findByText('Despensa')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Nueva categoría' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Editar / }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Eliminar / }),
    ).not.toBeInTheDocument()
  })

  it('FR-CAT-01: crea con POST /categories desde el modal', async () => {
    const user = userEvent.setup()
    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Nueva categoría' }))

    const dialog = screen.getByRole('dialog', { name: 'Nueva categoría' })

    await user.type(within(dialog).getByLabelText('Nombre'), 'Bebidas')
    await user.type(
      within(dialog).getByLabelText('Descripción'),
      'Refrescos y jugos.',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Crear categoría' }),
    )

    await waitFor(() => expect(postRequests).toHaveLength(1))
    expect(postRequests[0]).toEqual({
      name: 'Bebidas',
      description: 'Refrescos y jugos.',
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-CAT-01: edita con PUT /categories/{id} enviando nombre y descripción', async () => {
    const user = userEvent.setup()
    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Editar Despensa' }))

    const dialog = screen.getByRole('dialog', { name: 'Editar categoría' })
    const name = within(dialog).getByLabelText('Nombre')

    expect(name).toHaveValue('Despensa')
    expect(within(dialog).getByLabelText('Descripción')).toHaveValue(
      'Arroz, aceite y conservas.',
    )

    await user.clear(name)
    await user.type(name, 'Abarrotes')
    await user.click(
      within(dialog).getByRole('button', { name: 'Guardar cambios' }),
    )

    await waitFor(() => expect(putRequests).toHaveLength(1))
    expect(putRequests[0]).toEqual({
      id: 1,
      payload: {
        name: 'Abarrotes',
        description: 'Arroz, aceite y conservas.',
      },
    })
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-CAT-01: pide confirmación y no elimina al cancelar', async () => {
    const user = userEvent.setup()
    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Eliminar Despensa' }))

    const dialog = screen.getByRole('dialog', { name: 'Eliminar categoría' })

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(deleteRequests).toHaveLength(0)
  })

  it('FR-CAT-01: elimina con DELETE /categories/{id} solo después de confirmar', async () => {
    const user = userEvent.setup()
    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Eliminar Despensa' }))
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Eliminar categoría' }),
      ).getByRole('button', { name: 'Eliminar' }),
    )

    await waitFor(() => expect(deleteRequests).toEqual([1]))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
  })

  it('FR-CAT-04: una categoría en uso muestra un mensaje legible y no se borra', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.delete(`${API}/categories/:id`, () =>
        HttpResponse.json(
          { message: 'A database error occurred.' },
          { status: 500 },
        ),
      ),
    )

    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Eliminar Despensa' }))
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Eliminar categoría' }),
      ).getByRole('button', { name: 'Eliminar' }),
    )

    expect(
      await screen.findByText(
        'No se puede eliminar: tiene productos asociados.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('dialog', { name: 'Eliminar categoría' }),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('table')).getByText('Despensa'),
    ).toBeInTheDocument()
  })

  it('SA-06: un 422 se mapea al campo y enfoca el primero', async () => {
    const user = userEvent.setup()

    server.use(
      mswHttp.post(`${API}/categories/`, () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Validation error.',
            errors: [
              {
                field: 'body -> name',
                message: 'El nombre ya está registrado.',
              },
            ],
          },
          { status: 422 },
        ),
      ),
    )

    renderCategoriesPage()

    expect(await screen.findByText('Despensa')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Nueva categoría' }))

    const dialog = screen.getByRole('dialog', { name: 'Nueva categoría' })
    const name = within(dialog).getByLabelText('Nombre')

    await user.type(name, 'Bebidas')
    await user.click(
      within(dialog).getByRole('button', { name: 'Crear categoría' }),
    )

    expect(await screen.findByText('El nombre ya está registrado.')).toBeInTheDocument()
    expect(name).toHaveFocus()
    expect(
      screen.getByRole('dialog', { name: 'Nueva categoría' }),
    ).toBeInTheDocument()
  })

  it('FR-CAT-01: muestra el vacío cuando no hay categorías', async () => {
    server.use(
      mswHttp.get(`${API}/categories/`, () =>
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

    renderCategoriesPage()

    expect(
      await screen.findByText('No hay categorías registradas.'),
    ).toBeInTheDocument()
    expect(screen.getByText('0 categorías registradas')).toBeInTheDocument()
  })

  it('FR-CAT-01: muestra el error real y reintenta', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/categories/`, () => {
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({
          success: true,
          data: [category()],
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

    renderCategoriesPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Despensa')).toBeInTheDocument()
    expect(calls).toBe(2)
  })
})
