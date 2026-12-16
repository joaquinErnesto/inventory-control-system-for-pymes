import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http as mswHttp, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { formatDateTime } from '../../../shared/lib/dates'
import type { OwnPasswordPayload, ProfileDto } from '../types'
import { ProfilePage } from './ProfilePage'

const API = import.meta.env.VITE_API_BASE_URL

const PROFILE: ProfileDto = {
  id: 2,
  username: 'operador',
  role: 'employee',
  created_at: '2026-11-20T09:15:00',
}

let profileRequests = 0
let passwordRequests: OwnPasswordPayload[] = []

const server = setupServer(
  mswHttp.get(`${API}/users/me`, () => {
    profileRequests += 1

    return HttpResponse.json({ success: true, data: PROFILE })
  }),
  mswHttp.put(`${API}/users/me/password`, async ({ request }) => {
    passwordRequests.push((await request.json()) as OwnPasswordPayload)

    return HttpResponse.json({
      success: true,
      message: 'Password updated successfully',
    })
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

async function openPasswordDialog() {
  const security = await screen.findByRole('region', { name: 'Seguridad' })

  await userEvent
    .setup()
    .click(within(security).getByRole('button', { name: 'Cambiar contraseña' }))

  return screen.getByRole('dialog', { name: 'Cambiar contraseña' })
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  profileRequests = 0
  passwordRequests = []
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

  it('FR-PROF-02: el cambio de contraseña propia está habilitado (B8)', async () => {
    renderPage()

    const security = await screen.findByRole('region', { name: 'Seguridad' })
    const button = within(security).getByRole('button', {
      name: 'Cambiar contraseña',
    })

    expect(button).toBeEnabled()
    expect(
      within(security).getByText(/al menos 8 caracteres/),
    ).toBeInTheDocument()
  })

  it('FR-PROF-02: envía current_password y new_password y confirma el cambio', async () => {
    const user = userEvent.setup()

    renderPage()

    const security = await screen.findByRole('region', { name: 'Seguridad' })

    await user.click(
      within(security).getByRole('button', { name: 'Cambiar contraseña' }),
    )

    const dialog = screen.getByRole('dialog', { name: 'Cambiar contraseña' })

    await user.type(
      within(dialog).getByLabelText('Contraseña actual'),
      'employee123',
    )
    await user.type(
      within(dialog).getByLabelText('Nueva contraseña'),
      'newemployee456',
    )
    await user.type(
      within(dialog).getByLabelText('Repite la nueva contraseña'),
      'newemployee456',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Cambiar contraseña' }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Contraseña actualizada.',
    )
    expect(
      screen.queryByRole('dialog', { name: 'Cambiar contraseña' }),
    ).not.toBeInTheDocument()
    expect(passwordRequests).toEqual([
      {
        current_password: 'employee123',
        new_password: 'newemployee456',
      },
    ])
  })

  it('FR-PROF-02: muestra el error real cuando la contraseña actual no coincide', async () => {
    server.use(
      mswHttp.put(`${API}/users/me/password`, () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Current password is incorrect.',
          },
          { status: 400 },
        ),
      ),
    )

    const user = userEvent.setup()

    renderPage()

    const dialog = await openPasswordDialog()

    await user.type(
      within(dialog).getByLabelText('Contraseña actual'),
      'wrongpassword',
    )
    await user.type(
      within(dialog).getByLabelText('Nueva contraseña'),
      'newemployee456',
    )
    await user.type(
      within(dialog).getByLabelText('Repite la nueva contraseña'),
      'newemployee456',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Cambiar contraseña' }),
    )

    expect(
      await within(dialog).findByText('La contraseña actual no es correcta.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('dialog', { name: 'Cambiar contraseña' }),
    ).toBeInTheDocument()
  })

  it('FR-PROF-02: valida la longitud y la confirmación antes de enviar', async () => {
    const user = userEvent.setup()

    renderPage()

    const dialog = await openPasswordDialog()

    await user.type(
      within(dialog).getByLabelText('Contraseña actual'),
      'employee123',
    )
    await user.type(within(dialog).getByLabelText('Nueva contraseña'), '1234567')
    await user.type(
      within(dialog).getByLabelText('Repite la nueva contraseña'),
      'different456',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Cambiar contraseña' }),
    )

    expect(
      await within(dialog).findByText(
        'La nueva contraseña debe tener al menos 8 caracteres.',
      ),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('Las contraseñas no coinciden.'),
    ).toBeInTheDocument()
    expect(passwordRequests).toHaveLength(0)
  })

  it('FR-PROF-02: rechaza una nueva contraseña igual a la actual', async () => {
    const user = userEvent.setup()

    renderPage()

    const dialog = await openPasswordDialog()

    await user.type(
      within(dialog).getByLabelText('Contraseña actual'),
      'employee123',
    )
    await user.type(
      within(dialog).getByLabelText('Nueva contraseña'),
      'employee123',
    )
    await user.type(
      within(dialog).getByLabelText('Repite la nueva contraseña'),
      'employee123',
    )
    await user.click(
      within(dialog).getByRole('button', { name: 'Cambiar contraseña' }),
    )

    expect(
      await within(dialog).findByText(
        'La nueva contraseña debe ser distinta de la actual.',
      ),
    ).toBeInTheDocument()
    expect(passwordRequests).toHaveLength(0)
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
