import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { authContextValue } from '../../../test/auth'
import { AuthContext } from '../../auth/authContext'
import type { UserRole } from '../../auth/types'
import { MobileMenu } from './MobileMenu'

function renderMobileMenu(role: UserRole = 'admin', initialPath = '/panel') {
  render(
    <AuthContext.Provider value={authContextValue(role)}>
      <MemoryRouter initialEntries={[initialPath]}>
        <MobileMenu />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('MobileMenu', () => {
  it('FR-SHELL-06: el botón abre el menú y el cierre lo oculta', async () => {
    renderMobileMenu()

    const user = userEvent.setup()
    const trigger = screen.getByRole('button', { name: 'Abrir menú' })

    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    await user.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Menú de navegación' })

    expect(dialog).toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar menú' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('FR-SHELL-06: el menú se cierra al navegar y respeta los permisos del rol', async () => {
    renderMobileMenu('employee')

    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))

    const dialog = screen.getByRole('dialog', { name: 'Menú de navegación' })
    const productsLink = within(dialog).getByRole('link', { name: 'Productos' })

    expect(productsLink).toHaveAttribute('href', '/products')
    expect(within(dialog).queryByRole('link', { name: 'Reportes' })).not.toBeInTheDocument()

    await user.click(productsLink)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('FR-SHELL-06: Escape cierra el menú y devuelve el foco al botón', async () => {
    renderMobileMenu()

    const user = userEvent.setup()
    const trigger = screen.getByRole('button', { name: 'Abrir menú' })

    await user.click(trigger)
    expect(screen.getByRole('dialog', { name: 'Menú de navegación' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveFocus()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})
