import { useRef, type ReactNode } from 'react'
import { Alert } from '../feedback/Alert'
import { Button } from '../ui/Button'
import { Dialog } from './Dialog'

type ConfirmDialogProps = {
  title: string
  description: ReactNode
  confirmLabel: string
  pendingLabel?: string
  cancelLabel?: string
  isPending?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  pendingLabel,
  cancelLabel = 'Cancelar',
  isPending = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  return (
    <Dialog
      title={title}
      description={description}
      isPending={isPending}
      initialFocusRef={cancelRef}
      onClose={onCancel}
    >
      {error ? (
        <div className="mt-3">
          <Alert>{error}</Alert>
        </div>
      ) : null}

      <div className="mt-5 flex justify-end gap-2">
        <Button
          ref={cancelRef}
          variant="ghost"
          className="h-9 border border-line px-3"
          disabled={isPending}
          onClick={onCancel}
        >
          {cancelLabel}
        </Button>
        <Button
          variant="danger"
          className="h-9 px-3"
          disabled={isPending}
          aria-busy={isPending}
          onClick={onConfirm}
        >
          {isPending && pendingLabel ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
