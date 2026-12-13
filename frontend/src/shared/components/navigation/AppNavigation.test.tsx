import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { authContextValue } from '../../../test/auth'
import { AuthContext } from '../../auth/authContext'
import type { UserRole } from '../../auth/types'
import { AppNavigation } from './AppNavigation'

function renderNavigation(role: UserRole, initialPath = '/') {
  render(
    <AuthContext.Provider value={authContextValue(role)}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppNavigation />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('AppNavigation', () => {
  it('FR-SHELL-02: el admin ve Reportes, Usuarios y Recepción', () => {
    renderNavigation('admin')

    expect(screen.getByRole('link', { name: 'Reportes' })).toHaveAttribute('href', '/reports')
    expect(screen.getByRole('link', { name: 'Usuarios' })).toHaveAttribute('href', '/users')
    expect(screen.getByRole('link', { name: 'Recepción' })).toHaveAttribute(
      'href',
      '/inventory/receive',
    )
    expect(screen.getByText('Análisis')).toBeInTheDocument()
    expect(screen.getByText('Administración')).toBeInTheDocument()
  })

  it('FR-SHELL-02: el empleado no ve Reportes, Usuarios ni Recepción', () => {
    renderNavigation('employee')

    expect(screen.queryByRole('link', { name: 'Reportes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Recepción' })).not.toBeInTheDocument()
    expect(screen.queryByText('Análisis')).not.toBeInTheDocument()
    expect(screen.queryByText('Administración')).not.toBeInTheDocument()
  })

  it('FR-SHELL-02: el empleado conserva la navegación de lectura permitida', () => {
    renderNavigation('employee')

    expect(screen.getByRole('link', { name: 'Operación' })).toHaveAttribute('href', '/operacion')
    expect(screen.getByRole('link', { name: 'Productos' })).toHaveAttribute('href', '/products')
    expect(screen.getByRole('link', { name: 'Lotes' })).toHaveAttribute('href', '/inventory/batches')
    expect(screen.getByRole('link', { name: 'Categorías' })).toHaveAttribute('href', '/categories')
    expect(screen.getByRole('link', { name: 'Proveedores' })).toHaveAttribute('href', '/suppliers')
    expect(screen.getByRole('link', { name: 'Clientes' })).toHaveAttribute('href', '/customers')
  })

  it('FR-SHELL-02: cada rol ve solo su panel de inicio', () => {
    renderNavigation('admin')

    expect(screen.getByRole('link', { name: 'Panel' })).toHaveAttribute('href', '/panel')
    expect(screen.queryByRole('link', { name: 'Operación' })).not.toBeInTheDocument()
  })

  it('FR-SHELL-03: marca la ruta activa con aria-current', () => {
    renderNavigation('admin', '/products')

    expect(screen.getByRole('link', { name: 'Productos' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Ventas' })).not.toHaveAttribute('aria-current')
  })
})
