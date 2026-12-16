import { useRef, useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from './Dialog'

type HarnessProps = {
  isPending?: boolean
  focusField?: boolean
  onClose?: () => void
}

function Harness({
  isPending = false,
  focusField = false,
  onClose,
}: HarnessProps) {
  const [open, setOpen] = useState(false)
  const fieldRef = useRef<HTMLInputElement>(null)

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>

      {open ? (
        <Dialog
          title="Título del diálogo"
          description="Descripción del diálogo"
          isPending={isPending}
          initialFocusRef={focusField ? fieldRef : undefined}
          onClose={() => {
            onClose?.()
            setOpen(false)
          }}
        >
          <input ref={fieldRef} aria-label="Campo" />
          <button type="button">Aceptar</button>
        </Dialog>
      ) : null}
    </div>
  )
}

describe('Dialog', () => {
  it('FR-UI-05: declara el diálogo, su título y su descripción', async () => {
    render(<Harness />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Abrir' }))

    const dialog = screen.getByRole('dialog')

    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleName('Título del diálogo')
    expect(dialog).toHaveAccessibleDescription('Descripción del diálogo')
  })

  it('FR-UI-05: enfoca el primer control y atrapa el foco en ambos sentidos', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.click(screen.getByRole('button', { name: 'Abrir' }))

    const close = screen.getByRole('button', { name: 'Cerrar' })
    const field = screen.getByLabelText('Campo')
    const accept = screen.getByRole('button', { name: 'Aceptar' })

    expect(close).toHaveFocus()

    await user.tab()
    expect(field).toHaveFocus()

    await user.tab()
    expect(accept).toHaveFocus()

    await user.tab()
    expect(close).toHaveFocus()

    await user.tab({ shift: true })
    expect(accept).toHaveFocus()
  })

  it('FR-UI-09: el diálogo y el fondo usan las animaciones compartidas', async () => {
    const user = userEvent.setup()

    render(<Harness />)

    await user.click(screen.getByRole('button', { name: 'Abrir' }))

    expect(screen.getByRole('dialog')).toHaveClass('motion-dialog')
    expect(
      document.querySelector('.motion-backdrop'),
    ).toBeInTheDocument()
  })

  it('FR-UI-05: respeta el foco inicial solicitado', async () => {
    render(<Harness focusField />)

    await userEvent.setup().click(screen.getByRole('button', { name: 'Abrir' }))

    expect(screen.getByLabelText('Campo')).toHaveFocus()
  })

  it('FR-UI-05: cierra con Escape y devuelve el foco al disparador', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<Harness onClose={onClose} />)

    const trigger = screen.getByRole('button', { name: 'Abrir' })

    await user.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('FR-UI-05: mientras está pendiente no se cierra', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<Harness isPending onClose={onClose} />)

    await user.click(screen.getByRole('button', { name: 'Abrir' }))

    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeDisabled()

    await user.keyboard('{Escape}')

    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
