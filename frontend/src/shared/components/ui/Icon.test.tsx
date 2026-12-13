import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Icon } from './Icon'

describe('Icon', () => {
  it('FR-UI-06: es decorativo y queda oculto para lectores de pantalla', () => {
    render(<Icon name="inventory_2" />)

    const icon = screen.getByText('inventory_2')

    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(icon).toHaveClass('material-symbols-outlined')
  })

  it('FR-UI-06: acepta clases de tamaño sin perder el ocultamiento', () => {
    const { container } = render(
      <Icon name="close" className="text-[18px]" />,
    )

    const icon = container.firstElementChild

    expect(icon).toHaveClass('text-[18px]')
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })
})
