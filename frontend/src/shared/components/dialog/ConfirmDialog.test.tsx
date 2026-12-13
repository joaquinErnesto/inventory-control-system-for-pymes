import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

type HarnessProps = {
  isPending?: boolean
  onConfirm?: () => void
}

function Harness({ isPending = false, onConfirm = () => {} }: HarnessProps) {
  const [open, setOpen] = useState(false)

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>

      {open ? (
        <ConfirmDialog
          title="Eliminar producto"
          description="¿Seguro que quieres eliminarlo?"
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          isPending={isPending}
          onConfirm={onConfirm}
          onCancel={() => setOpen(false)}
        />
      ) : null}
    </div>
  )
}

describe('ConfirmDialog', () => {
  it('FR-UI-05: enfoca la acción segura y restaura el foco al cerrar', async () => {
    const user = userEvent.setup()

    render(<Harness />)

    const trigger = screen.getByRole('button', { name: 'Abrir' })
    await user.click(trigger)

    const cancel = screen.getByRole('button', { name: 'Cancelar' })
    expect(cancel).toHaveFocus()

    await user.click(cancel)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('FR-UI-05: cierra con Escape y atrapa el foco entre sus controles', async () => {
    const user = userEvent.setup()

    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))

    const close = screen.getByRole('button', { name: 'Cerrar' })
    const cancel = screen.getByRole('button', { name: 'Cancelar' })
    const confirm = screen.getByRole('button', { name: 'Eliminar' })

    await user.tab()
    expect(confirm).toHaveFocus()

    await user.tab()
    expect(close).toHaveFocus()

    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()

    await user.tab({ shift: true })
    expect(cancel).toHaveFocus()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('FR-PROD-06: ejecuta la confirmación', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(<Harness onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    await user.click(screen.getByRole('button', { name: 'Eliminar' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('FR-UI-05: bloquea el cierre mientras la acción está pendiente', async () => {
    const user = userEvent.setup()

    render(<Harness isPending />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))

    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Eliminando…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeDisabled()

    await user.keyboard('{Escape}')

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
