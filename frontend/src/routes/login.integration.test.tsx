import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { AuthProvider } from '../shared/auth/AuthProvider'
import { dashboardHandlers } from '../test/dashboardHandlers'
import { loadSession } from '../features/auth/session'
import { appRoutes } from './AppRoutes'

const API = 'http://localhost:8000/api/v1'

const ACCOUNTS = {
  admin_user2: {
    password: 'admin1234',
    token: 'token-admin',
    id: 1,
    role: 'admin',
  },
  employee2: {
    password: 'employee1234',
    token: 'token-employee',
    id: 2,
    role: 'employee',
  },
} as const

type Account = (typeof ACCOUNTS)[keyof typeof ACCOUNTS]

const tokenRequests: { contentType: string | null; body: URLSearchParams }[] = []

const server = setupServer(
  ...dashboardHandlers,
  http.post(`${API}/token`, async ({ request }) => {
    const body = new URLSearchParams(await request.text())

    tokenRequests.push({
      contentType: request.headers.get('content-type'),
      body,
    })

    const account = ACCOUNTS[body.get('username') as keyof typeof ACCOUNTS]

    if (!account || account.password !== body.get('password')) {
      return HttpResponse.json(
        { success: false, message: 'Incorrect username or password' },
        { status: 401 },
      )
    }

    return HttpResponse.json({ access_token: account.token, token_type: 'bearer' })
  }),
  http.get(`${API}/users/me`, ({ request }) => {
    const authorization = request.headers.get('Authorization')
    const account = Object.entries(ACCOUNTS).find(
      ([, candidate]) => `Bearer ${candidate.token}` === authorization,
    )

    if (!account) {
      return HttpResponse.json(
        { success: false, message: 'Invalid authentication token.' },
        { status: 401 },
      )
    }

    const [username, user] = account as [string, Account]

    return HttpResponse.json({
      success: true,
      data: {
        id: user.id,
        username,
        role: user.role,
        created_at: '2026-12-01T09:00:00',
      },
    })
  }),
)

function renderLogin() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const router = createMemoryRouter(appRoutes, { initialEntries: ['/login'] })

  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider loadSession={loadSession}>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

async function submitCredentials(username: string, password: string) {
  const user = userEvent.setup()
  const usernameField = await screen.findByLabelText('Usuario')

  await user.type(usernameField, username)
  await user.type(screen.getByLabelText('Contraseña'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())
beforeEach(() => {
  tokenRequests.length = 0
  window.localStorage.clear()
})

describe('login', () => {
  it('FR-AUTH-01: el admin inicia sesión, guarda el token y abre /panel', async () => {
    renderLogin()

    await submitCredentials('admin_user2', 'admin1234')

    expect(await screen.findByRole('heading', { name: 'Panel' })).toBeInTheDocument()
    expect(window.localStorage.getItem('baracoa.token')).toBe('token-admin')
    expect(tokenRequests).toHaveLength(1)
    expect(tokenRequests[0]?.contentType).toContain('application/x-www-form-urlencoded')
    expect(tokenRequests[0]?.body.get('username')).toBe('admin_user2')
    expect(tokenRequests[0]?.body.get('password')).toBe('admin1234')
  })

  it('FR-AUTH-01: el empleado inicia sesión y abre /operacion', async () => {
    renderLogin()

    await submitCredentials('employee2', 'employee1234')

    expect(await screen.findByRole('heading', { name: 'Operación' })).toBeInTheDocument()
    expect(window.localStorage.getItem('baracoa.token')).toBe('token-employee')
  })

  it('FR-AUTH-01: no conserva el token si falla la hidratación del usuario', async () => {
    server.use(
      http.get(`${API}/users/me`, () =>
        HttpResponse.json(
          { success: false, message: 'Invalid authentication token.' },
          { status: 401 },
        ),
      ),
    )
    renderLogin()

    await submitCredentials('admin_user2', 'admin1234')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo iniciar sesión. Inténtalo de nuevo.',
    )
    expect(window.localStorage.getItem('baracoa.token')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Panel' })).not.toBeInTheDocument()
  })

  it('FR-AUTH-02: con contraseña incorrecta permanece en el login y no guarda token', async () => {
    renderLogin()

    await submitCredentials('admin_user2', 'incorrecta')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Usuario o contraseña incorrectos.',
    )
    expect(window.localStorage.getItem('baracoa.token')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Panel' })).not.toBeInTheDocument()
    expect(tokenRequests).toHaveLength(1)
  })

  it('FR-AUTH-02: un usuario inexistente recibe el mismo mensaje que una contraseña incorrecta', async () => {
    renderLogin()

    await submitCredentials('usuario_inexistente', 'incorrecta')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Usuario o contraseña incorrectos.',
    )
    expect(screen.queryByText(/inexistente/i)).not.toBeInTheDocument()
    expect(window.localStorage.getItem('baracoa.token')).toBeNull()
  })

  it('FR-AUTH-02: informa cuando no hay conexión con el servidor', async () => {
    server.use(http.post(`${API}/token`, () => HttpResponse.error()))
    renderLogin()

    await submitCredentials('admin_user2', 'admin1234')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sin conexión con el servidor. Inténtalo de nuevo.',
    )
    expect(window.localStorage.getItem('baracoa.token')).toBeNull()
  })

  it('FR-AUTH-02: deshabilita el botón mientras el login está en curso', async () => {
    server.use(
      http.post(`${API}/token`, async () => {
        await delay(100)

        return HttpResponse.json(
          { success: false, message: 'Incorrect username or password' },
          { status: 401 },
        )
      }),
    )
    renderLogin()

    await submitCredentials('admin_user2', 'admin1234')

    expect(screen.getByRole('button', { name: 'Entrando…' })).toBeDisabled()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Usuario o contraseña incorrectos.',
    )
  })

  it('FR-DATA-05: un 422 del backend pinta el error en el campo y enfoca el primero', async () => {
    server.use(
      http.post(`${API}/token`, () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Validation error.',
            errors: [
              { field: 'body -> username', message: 'El usuario es obligatorio' },
            ],
          },
          { status: 422 },
        ),
      ),
    )
    renderLogin()

    await submitCredentials('admin_user2', 'admin1234')

    expect(await screen.findByText('El usuario es obligatorio')).toBeInTheDocument()
    expect(screen.getByLabelText('Usuario')).toHaveFocus()
    expect(window.localStorage.getItem('baracoa.token')).toBeNull()
  })
})
