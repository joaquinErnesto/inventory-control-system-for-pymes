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
  it('FR-REP-01: navega a los cuatro reportes reales', () => {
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
      screen.getByRole('link', { name: /Auditoría de lote/ }),
    ).toHaveAttribute('href', '/reports/batch-audit')

    expect(
      screen.getByRole('list', { name: 'Reportes disponibles' }),
    ).toBeInTheDocument()
  })

  it('D-07: el hub no ofrece exportación CSV', () => {
    renderHub()

    expect(
      screen.queryByRole('button', { name: 'Exportar CSV' }),
    ).not.toBeInTheDocument()
  })
})
