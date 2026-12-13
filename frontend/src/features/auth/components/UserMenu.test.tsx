import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { authContextValue } from '../../../test/auth'
import { AuthContext } from '../../../shared/auth/authContext'
import type { UserRole } from '../../../shared/auth/types'
import { UserMenu } from './UserMenu'

function renderUserMenu(role: UserRole) {
  const queryClient = new QueryClient()

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authContextValue(role)}>
        <MemoryRouter>
          <UserMenu />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  )
}

describe('UserMenu', () => {
  it('FR-SHELL-03: muestra el usuario y el rol reales de useAuth', () => {
    renderUserMenu('admin')

    const menu = screen.getByRole('group', { name: 'Menú de usuario' })

    expect(within(menu).getByText('admin_test')).toBeInTheDocument()
    expect(within(menu).getByText('Administrador')).toBeInTheDocument()
    expect(within(menu).getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Mi perfil' })).toHaveAttribute(
      'href',
      '/profile',
    )
  })

  it('FR-SHELL-03: muestra el rol de empleado para un usuario empleado', () => {
    renderUserMenu('employee')

    const menu = screen.getByRole('group', { name: 'Menú de usuario' })

    expect(within(menu).getByText('employee_test')).toBeInTheDocument()
    expect(within(menu).getByText('Empleado')).toBeInTheDocument()
  })
})
