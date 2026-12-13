import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DashboardCard } from './DashboardCard'

const baseProps = {
  title: 'Tarjeta de prueba',
  icon: 'warning',
  isLoading: false,
  isError: false,
  onRetry: () => {},
  isEmpty: false,
  emptyMessage: 'Sin datos para mostrar.',
}

describe('DashboardCard', () => {
  it('FR-DASH-04: muestra el contenido cuando la consulta tiene datos', () => {
    render(
      <DashboardCard {...baseProps}>
        <p>Contenido real</p>
      </DashboardCard>,
    )

    expect(screen.getByText('Contenido real')).toBeInTheDocument()
    expect(screen.queryByText('Sin datos para mostrar.')).not.toBeInTheDocument()
  })

  it('FR-DASH-04: muestra su propio estado de carga sin el contenido', () => {
    render(
      <DashboardCard {...baseProps} isLoading>
        <p>Contenido real</p>
      </DashboardCard>,
    )

    expect(screen.getByRole('heading', { name: 'Tarjeta de prueba' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tarjeta de prueba' }).closest('section'))
      .toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('Contenido real')).not.toBeInTheDocument()
  })

  it('FR-DASH-04: muestra el mensaje vacío cuando la consulta no devuelve filas', () => {
    render(
      <DashboardCard {...baseProps} isEmpty>
        <p>Contenido real</p>
      </DashboardCard>,
    )

    expect(screen.getByText('Sin datos para mostrar.')).toBeInTheDocument()
    expect(screen.queryByText('Contenido real')).not.toBeInTheDocument()
  })

  it('FR-DASH-04: muestra el error de la tarjeta y permite reintentar', async () => {
    const onRetry = vi.fn()
    const user = userEvent.setup()

    render(
      <DashboardCard {...baseProps} isError error={new Error('boom')} onRetry={onRetry}>
        <p>Contenido real</p>
      </DashboardCard>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudo completar la solicitud. Inténtalo de nuevo.',
    )
    expect(screen.queryByText('Contenido real')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
