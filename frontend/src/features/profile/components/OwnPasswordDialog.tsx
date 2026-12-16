import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { normalizeApiError } from '../../../shared/api/errors'
import { Dialog } from '../../../shared/components/dialog/Dialog'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { PASSWORD_MIN_LENGTH } from '../../../shared/constants/validation'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { profileRequestErrorMessage } from '../errors'
import { useChangeOwnPassword } from '../hooks/useProfile'
import type { OwnPasswordFormValues } from '../types'
import { ownPasswordSchema } from '../validators/ownPasswordSchema'

type OwnPasswordDialogProps = {
  onClose: () => void
  onSuccess: () => void
}

const FIELD_ORDER = ['current_password', 'new_password', 'confirm'] as const

/**
 * `FR-PROF-02` / B8: sends `{ current_password, new_password }` to
 * `PUT /users/me/password`. The confirmation field never leaves the dialog.
 */
export function OwnPasswordDialog({
  onClose,
  onSuccess,
}: OwnPasswordDialogProps) {
  const currentPasswordRef = useRef<HTMLInputElement>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const changePassword = useChangeOwnPassword()

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<OwnPasswordFormValues>({
    resolver: zodResolver(ownPasswordSchema),
    defaultValues: { current_password: '', new_password: '', confirm: '' },
  })

  const currentPasswordField = register('current_password')

  const submit = handleSubmit(
    async (values) => {
      setFormError(null)

      try {
        await changePassword.mutateAsync({
          current_password: values.current_password,
          new_password: values.new_password,
        })

        onSuccess()
      } catch (error) {
        const apiError = normalizeApiError(error)

        if (Object.keys(apiError.fields).length > 0) {
          mapApiErrorToForm(apiError, { setError, setFocus }, FIELD_ORDER)
          return
        }

        setFormError(profileRequestErrorMessage(error))
      }
    },
    (formErrors) => {
      const firstInvalid = FIELD_ORDER.find((field) => formErrors[field])

      if (firstInvalid) {
        setFocus(firstInvalid)
      }
    },
  )

  return (
    <Dialog
      title="Cambiar contraseña"
      description={`Confirma tu contraseña actual. La nueva debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`}
      isPending={isSubmitting}
      initialFocusRef={currentPasswordRef}
      onClose={onClose}
    >
      <form className="mt-4 space-y-4" noValidate onSubmit={submit}>
        {formError ? <Alert>{formError}</Alert> : null}

        <TextField
          label="Contraseña actual"
          type="password"
          autoComplete="current-password"
          error={errors.current_password?.message}
          {...currentPasswordField}
          ref={(element) => {
            currentPasswordField.ref(element)
            currentPasswordRef.current = element
          }}
        />

        <TextField
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.new_password?.message}
          {...register('new_password')}
        />

        <TextField
          label="Repite la nueva contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />

        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button
            variant="ghost"
            className="h-9 border border-line px-3"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Cambiar contraseña'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
