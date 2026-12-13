import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { UserDto } from '../types'
import { UserFormPage } from './UserFormPage'

const API = import.meta.env.VITE_API_BASE_URL

let createdPayloads: unknown[] = []
let updatedPayloads: Array<{ id: string | undefined; body: unknown }> = []
let detailRequests: string[] = []

const USER: UserDto = {
  id: 5,
  username: 'operador',
  role: 'employee',
  created_at: '2026-11-20T09:15:00',
}

const server = setupServer(
  mswHttp.post(`${API}/users/`, async ({ request }) => {
    createdPayloads.push(await request.json())

    return HttpResponse.json(
      { success: true, message: 'User created successfully', data: USER },
      { status: 201 },
    )
  }),
  mswHttp.get(`${API}/users/:userId`, ({ params }) => {
    detailRequests.push(String(params.userId))

    return HttpResponse.json({ success: true, data: USER })
  }),
  mswHttp.put(`${API}/users/:userId`, async ({ request, params }) => {
    updatedPayloads.push({ id: params.userId as string, body: await request.json() })

    return HttpResponse.json({
      success: true,
      message: 'User updated successfully',
      data: USER,
    })
  }),
)

function renderForm(entry: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  const router = createMemoryRouter(
    [
      { path: '/users', element: <h1>Lista de usuarios</h1> },
      { path: '/users/new', element: <UserFormPage /> },
      { path: '/users/:id/edit', element: <UserFormPage /> },
    ],
    { initialEntries: [entry] },
  )

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  createdPayloads = []
  updatedPayloads = []
  detailRequests = []
})
afterAll(() => server.close())

describe('UserFormPage (create)', () => {
  it('FR-USR-02: envía username, role y password a POST /users', async () => {
    const user = userEvent.setup()
    renderForm('/users/new')

    await user.type(screen.getByLabelText('Usuario'), 'supervisor')
    await user.type(screen.getByLabelText('Contraseña'), 'secreto123')
    await user.selectOptions(screen.getByLabelText('Rol'), 'admin')
    await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

    await waitFor(() => expect(createdPayloads).toHaveLength(1))

    expect(createdPayloads[0]).toEqual({
      username: 'supervisor',
      role: 'admin',
      password: 'secreto123',
    })

    expect(
      await screen.findByRole('heading', { name: 'Lista de usuarios' }),
    ).toBeInTheDocument()
  })

  it('FR-UI-04: bloquea el botón mientras la petición está en curso', async () => {
    server.use(
      mswHttp.post(`${API}/users/`, async () => {
        await delay(150)

        return HttpResponse.json(
          { success: true, message: 'User created successfully', data: USER },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    renderForm('/users/new')

    await user.type(screen.getByLabelText('Usuario'), 'supervisor')
    await user.type(screen.getByLabelText('Contraseña'), 'secreto123')
    await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

    const pending = await screen.findByRole('button', { name: 'Guardando…' })

    expect(pending).toBeDisabled()
    expect(pending).toHaveAttribute('aria-busy', 'true')

    expect(
      await screen.findByRole('heading', { name: 'Lista de usuarios' }),
    ).toBeInTheDocument()
  })

  it('FR-USR-02: valida usuario y contraseña antes de enviar', async () => {
    const user = userEvent.setup()
    renderForm('/users/new')

    await user.type(screen.getByLabelText('Usuario'), 'ab')
    await user.type(screen.getByLabelText('Contraseña'), '123')
    await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(
      await screen.findByText('El usuario debe tener al menos 3 caracteres.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('La contraseña debe tener al menos 8 caracteres.'),
    ).toBeInTheDocument()
    expect(createdPayloads).toHaveLength(0)
  })

  it('FR-USR-02: muestra el usuario duplicado sobre el campo', async () => {
    server.use(
      mswHttp.post(`${API}/users/`, () =>
        HttpResponse.json(
          { success: false, message: 'Username is already taken.' },
          { status: 400 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderForm('/users/new')

    await user.type(screen.getByLabelText('Usuario'), 'operador')
    await user.type(screen.getByLabelText('Contraseña'), 'secreto123')
    await user.click(screen.getByRole('button', { name: 'Crear usuario' }))

    expect(
      await screen.findByText('Ese nombre de usuario ya está en uso.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Lista de usuarios' }),
    ).not.toBeInTheDocument()
  })
})

describe('UserFormPage (edit)', () => {
  it('FR-USR-02: carga el usuario y actualiza sin contraseña', async () => {
    const user = userEvent.setup()
    renderForm('/users/5/edit')

    const username = await screen.findByLabelText('Usuario')

    await waitFor(() => expect(detailRequests).toEqual(['5']))
    expect(username).toHaveValue('operador')

    fireEvent.change(username, { target: { value: 'supervisor' } })
    await user.selectOptions(screen.getByLabelText('Rol'), 'admin')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(updatedPayloads).toHaveLength(1))

    expect(updatedPayloads[0]).toEqual({
      id: '5',
      body: { username: 'supervisor', role: 'admin' },
    })

    expect(
      await screen.findByRole('heading', { name: 'Lista de usuarios' }),
    ).toBeInTheDocument()
  })

  it('FR-USR-02: no muestra el campo de contraseña al editar', async () => {
    renderForm('/users/5/edit')

    await screen.findByLabelText('Usuario')

    expect(
      screen.queryByLabelText('Contraseña'),
    ).not.toBeInTheDocument()
  })

  it('FR-USR-02: muestra un error legible cuando el ID no es válido', async () => {
    renderForm('/users/abc/edit')

    expect(
      screen.getByText('El usuario solicitado no existe.'),
    ).toBeInTheDocument()
    expect(detailRequests).toHaveLength(0)
  })
})
