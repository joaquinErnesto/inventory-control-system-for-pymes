import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ReportsHubPage } from './ReportsHubPage'

function renderHub() {
  render(
    <MemoryRouter>
      <ReportsHubPage />
    </MemoryRouter>,
  )
}

describe('ReportsHubPage', () => {
  it('FR-REP-01: navega a los tres reportes reales', () => {
    renderHub()

    expect(screen.getByRole('link', { name: /Stock bajo/ })).toHaveAttribute(
      'href',
      '/reports/low-stock',
    )
    expect(
      screen.getByRole('link', { name: /Próximos a vencer/ }),
    ).toHaveAttribute('href', '/reports/expiring')
    expect(
      screen.getByRole('link', { name: /Desempeño de ventas/ }),
    ).toHaveAttribute('href', '/reports/sales-performance')

    expect(
      screen.getByRole('list', { name: 'Reportes disponibles' }),
    ).toBeInTheDocument()
  })

  it('FR-REP-01: la exportación CSV está deshabilitada y explicada', () => {
    renderHub()

    const exportButton = screen.getByRole('button', { name: 'Exportar CSV' })

    expect(exportButton).toBeDisabled()
    expect(
      screen.getByText(/La API no expone exportación a CSV/),
    ).toBeInTheDocument()
    expect(exportButton).toHaveAccessibleDescription(
      /La API no expone exportación a CSV/,
    )
  })
})
