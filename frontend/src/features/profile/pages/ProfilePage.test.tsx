import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { formatDateTime } from '../../../shared/lib/dates'
import type { ProfileDto } from '../types'
import { ProfilePage } from './ProfilePage'

const API = import.meta.env.VITE_API_BASE_URL

const PROFILE: ProfileDto = {
  id: 2,
  username: 'operador',
  role: 'employee',
  created_at: '2026-11-20T09:15:00',
}

let profileRequests = 0

const server = setupServer(
  mswHttp.get(`${API}/users/me`, () => {
    profileRequests += 1

    return HttpResponse.json({ success: true, data: PROFILE })
  }),
)

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  render(
    <QueryClientProvider client={queryClient}>
      <ProfilePage />
    </QueryClientProvider>,
  )
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  profileRequests = 0
})
afterAll(() => server.close())

describe('ProfilePage', () => {
  it('FR-PROF-01: muestra los cuatro campos reales de GET /users/me', async () => {
    renderPage()

    const account = await screen.findByRole('region', {
      name: 'Datos de la cuenta',
    })

    expect(profileRequests).toBe(1)
    expect(within(account).getByText('operador')).toBeInTheDocument()
    expect(within(account).getByText('Empleado')).toBeInTheDocument()
    expect(within(account).getByText('#2')).toBeInTheDocument()
    expect(
      within(account).getByText(formatDateTime(PROFILE.created_at)),
    ).toBeInTheDocument()
  })

  it('FR-PROF-01: no muestra preferencias sin backend', async () => {
    renderPage()

    await screen.findByRole('region', { name: 'Datos de la cuenta' })

    expect(
      screen.getByText(/Las preferencias de la cuenta se retiraron/),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: /preferencias/i }),
    ).not.toBeInTheDocument()
  })

  it('FR-PROF-02: el cambio de contraseña propia está deshabilitado y explicado (B8)', async () => {
    renderPage()

    const security = await screen.findByRole('region', { name: 'Seguridad' })
    const button = within(security).getByRole('button', {
      name: 'Cambiar contraseña',
    })

    expect(button).toBeDisabled()
    expect(
      within(security).getByText(/La API solo permite que un administrador/),
    ).toBeInTheDocument()
    expect(button).toHaveAccessibleDescription(
      /La API solo permite que un administrador/,
    )
  })

  it('FR-PROF-01: muestra el error y permite reintentar', async () => {
    const user = userEvent.setup()
    let calls = 0

    server.use(
      mswHttp.get(`${API}/users/me`, () => {
        calls += 1

        if (calls === 1) {
          return new HttpResponse(null, { status: 500 })
        }

        return HttpResponse.json({ success: true, data: PROFILE })
      }),
    )

    renderPage()

    expect(
      await screen.findByText(
        'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(
      await screen.findByRole('region', { name: 'Datos de la cuenta' }),
    ).toBeInTheDocument()
  })
})
