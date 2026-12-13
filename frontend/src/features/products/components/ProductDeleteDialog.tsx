import { ConfirmDialog } from '../../../shared/components/dialog/ConfirmDialog'
import { productRequestErrorMessage } from '../errors'
import type { ProductRow } from '../types'

type ProductDeleteDialogProps = {
  product: ProductRow
  isPending: boolean
  error: unknown
  hasError: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ProductDeleteDialog({
  product,
  isPending,
  error,
  hasError,
  onConfirm,
  onCancel,
}: ProductDeleteDialogProps) {
  return (
    <ConfirmDialog
      title="Eliminar producto"
      description={
        <>
          ¿Seguro que quieres eliminar{' '}
          <strong className="text-ink">{product.name}</strong>? Esta acción no
          se puede deshacer.
        </>
      }
      confirmLabel="Eliminar"
      pendingLabel="Eliminando…"
      isPending={isPending}
      error={hasError ? productRequestErrorMessage(error) : null}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}
