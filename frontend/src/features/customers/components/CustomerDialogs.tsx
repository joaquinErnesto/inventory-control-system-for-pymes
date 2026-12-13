import { ConfirmDialog } from '../../../shared/components/dialog/ConfirmDialog'
import { EMPTY_CUSTOMER_FORM } from '../constants'
import { mapCustomerRowToForm } from '../mappers'
import type {
  CustomerFormState,
  CustomerFormValues,
  CustomerRow,
} from '../types'
import { CustomerFormDialog } from './CustomerFormDialog'

type CustomerDialogsProps = {
  formState: CustomerFormState | null
  deleteTarget: CustomerRow | null
  isDeleting: boolean
  deleteError: string | null
  onSubmit: (values: CustomerFormValues) => Promise<void>
  onCloseForm: () => void
  onConfirmDelete: () => void
  onCancelDelete: () => void
}

export function CustomerDialogs({
  formState,
  deleteTarget,
  isDeleting,
  deleteError,
  onSubmit,
  onCloseForm,
  onConfirmDelete,
  onCancelDelete,
}: CustomerDialogsProps) {
  return (
    <>
      {formState ? (
        <CustomerFormDialog
          mode={formState.mode}
          defaultValues={
            formState.mode === 'edit'
              ? mapCustomerRowToForm(formState.customer)
              : EMPTY_CUSTOMER_FORM
          }
          onSubmit={onSubmit}
          onCancel={onCloseForm}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Eliminar cliente"
          description={
            <>
              ¿Seguro que quieres eliminar{' '}
              <strong className="text-ink">{deleteTarget.name}</strong>? Esta
              acción no se puede deshacer.
            </>
          }
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          isPending={isDeleting}
          error={deleteError}
          onConfirm={onConfirmDelete}
          onCancel={onCancelDelete}
        />
      ) : null}
    </>
  )
}
