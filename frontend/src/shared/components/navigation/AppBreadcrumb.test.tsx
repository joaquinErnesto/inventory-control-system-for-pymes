import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppBreadcrumb } from './AppBreadcrumb'

function renderBreadcrumb(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppBreadcrumb />
    </MemoryRouter>,
  )
}

describe('AppBreadcrumb', () => {
  it('FR-SHELL-03: muestra la sección y la página de la ruta activa', () => {
    renderBreadcrumb('/products')

    const breadcrumb = screen.getByRole('navigation', { name: 'Migas de pan' })

    expect(within(breadcrumb).getByText('Inventario')).toBeInTheDocument()
    expect(within(breadcrumb).getByText('Productos')).toHaveAttribute('aria-current', 'page')
  })

  it('FR-SHELL-03: mantiene la sección al entrar en una ruta anidada', () => {
    renderBreadcrumb('/inventory/batches/12')

    const breadcrumb = screen.getByRole('navigation', { name: 'Migas de pan' })

    expect(within(breadcrumb).getByText('Inventario')).toBeInTheDocument()
    expect(within(breadcrumb).getByText('Lotes')).toHaveAttribute('aria-current', 'page')
  })
})
