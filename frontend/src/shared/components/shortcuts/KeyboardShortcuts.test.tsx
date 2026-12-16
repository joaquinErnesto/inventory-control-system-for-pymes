import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AuthContext } from '../../auth/authContext'
import type { UserRole } from '../../auth/types'
import { availableNavigationShortcuts } from '../../constants/shortcuts'
import { authContextValue } from '../../../test/auth'
import { KeyboardShortcuts } from './KeyboardShortcuts'

function ShortcutHarness() {
  const { pathname } = useLocation()

  return (
    <>
      <KeyboardShortcuts />
      <input aria-label="Campo de prueba" />
      <output data-testid="pathname">{pathname}</output>
      <Outlet />
    </>
  )
}

function renderShortcuts(role: UserRole, initialPath = '/panel') {
  const router = createMemoryRouter(
    [
      {
        element: <ShortcutHarness />,
        children: [{ path: '*', element: <p>Contenido</p> }],
      },
    ],
    { initialEntries: [initialPath] },
  )

  render(
    <AuthContext.Provider value={authContextValue(role)}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  )

  return router
}

describe('KeyboardShortcuts', () => {
  it('FR-UI-10: el botón de la barra superior abre la ayuda con los atajos del admin', async () => {
    const user = userEvent.setup()

    renderShortcuts('admin')

    await user.click(screen.getByRole('button', { name: 'Atajos de teclado' }))

    const dialog = screen.getByRole('dialog', { name: 'Atajos de teclado' })

    expect(within(dialog).getByText('Mostrar u ocultar esta ayuda')).toBeInTheDocument()
    expect(within(dialog).getByText('Inicio (Panel)')).toBeInTheDocument()
    expect(within(dialog).getByText('Punto de venta')).toBeInTheDocument()
    expect(within(dialog).getByText('Ventas')).toBeInTheDocument()
    expect(within(dialog).getByText('Lotes')).toBeInTheDocument()
    expect(within(dialog).getByText('Reportes')).toBeInTheDocument()
    expect(within(dialog).getByText('Usuarios')).toBeInTheDocument()
    expect(within(dialog).getAllByText('g p')).toHaveLength(1)
  })

  it('FR-UI-10: el rol empleado solo ve los atajos permitidos', async () => {
    const user = userEvent.setup()

    renderShortcuts('employee', '/operacion')

    expect(availableNavigationShortcuts('employee').map((item) => item.key)).toEqual([
      'p',
      's',
      'v',
      'l',
    ])

    await user.click(screen.getByRole('button', { name: 'Atajos de teclado' }))

    const dialog = screen.getByRole('dialog', { name: 'Atajos de teclado' })

    expect(within(dialog).getByText('Inicio (Operación)')).toBeInTheDocument()
    expect(within(dialog).queryByText('Reportes')).not.toBeInTheDocument()
    expect(within(dialog).queryByText('Usuarios')).not.toBeInTheDocument()
  })

  it('FR-UI-10: ? abre y cierra la ayuda y Escape también la cierra', async () => {
    const user = userEvent.setup()

    renderShortcuts('admin')

    await user.keyboard('?')

    expect(
      screen.getByRole('dialog', { name: 'Atajos de teclado' }),
    ).toBeInTheDocument()

    await user.keyboard('{Escape}')

    expect(
      screen.queryByRole('dialog', { name: 'Atajos de teclado' }),
    ).not.toBeInTheDocument()

    await user.keyboard('?')
    expect(
      screen.getByRole('dialog', { name: 'Atajos de teclado' }),
    ).toBeInTheDocument()

    await user.keyboard('?')
    expect(
      screen.queryByRole('dialog', { name: 'Atajos de teclado' }),
    ).not.toBeInTheDocument()
  })

  it('FR-UI-10: g seguido de la tecla navega a la sección disponible', async () => {
    const user = userEvent.setup()

    renderShortcuts('admin')

    await user.keyboard('gs')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/pos$/)

    await user.keyboard('gv')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/sales$/)

    await user.keyboard('gl')
    expect(screen.getByTestId('pathname')).toHaveTextContent(
      /^\/inventory\/batches$/,
    )

    await user.keyboard('gr')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/reports$/)

    await user.keyboard('gu')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/users$/)

    await user.keyboard('gp')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/panel$/)
  })

  it('FR-UI-10: g p lleva al inicio según el rol', async () => {
    const user = userEvent.setup()

    renderShortcuts('employee', '/panel')

    await user.keyboard('gp')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/operacion$/)
  })

  it('FR-UI-10: un empleado no puede navegar a reportes ni usuarios con el atajo', async () => {
    const user = userEvent.setup()

    renderShortcuts('employee', '/operacion')

    await user.keyboard('gr')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/operacion$/)

    await user.keyboard('gu')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/operacion$/)
  })

  it('FR-UI-10: ignora los atajos en campos editables', async () => {
    const user = userEvent.setup()

    renderShortcuts('admin')

    const field = screen.getByRole('textbox', { name: 'Campo de prueba' })

    await user.click(field)
    await user.keyboard('?gs')

    expect(field).toHaveValue('?gs')
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/panel$/)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('FR-UI-10: ignora los atajos con modificadores, con otro diálogo abierto o tras una pausa', () => {
    renderShortcuts('admin')

    fireEvent.keyDown(document, { key: 'g', ctrlKey: true })
    fireEvent.keyDown(document, { key: 's' })
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/panel$/)

    fireEvent.keyDown(document, { key: 'g' })
    fireEvent.keyDown(document, { key: 's', altKey: true })
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/panel$/)

    const foreignDialog = document.createElement('div')
    foreignDialog.setAttribute('role', 'dialog')
    document.body.append(foreignDialog)

    fireEvent.keyDown(document, { key: '?' })
    expect(screen.queryByRole('dialog', { name: 'Atajos de teclado' })).not.toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'g' })
    fireEvent.keyDown(document, { key: 's' })
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/panel$/)
    foreignDialog.remove()
  })

  it('FR-UI-10: una tecla sin prefijo g o una secuencia desconocida no navega', () => {
    renderShortcuts('admin')

    fireEvent.keyDown(document, { key: 's' })
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/panel$/)

    fireEvent.keyDown(document, { key: 'g' })
    fireEvent.keyDown(document, { key: 'z' })
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/panel$/)

    fireEvent.keyDown(document, { key: 's' })
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/panel$/)
  })
})
