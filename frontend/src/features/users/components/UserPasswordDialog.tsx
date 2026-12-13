import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { normalizeApiError } from '../../../shared/api/errors'
import { Dialog } from '../../../shared/components/dialog/Dialog'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { PASSWORD_MIN_LENGTH } from '../constants'
import { userRequestErrorMessage } from '../errors'
import { useChangeUserPassword } from '../hooks/useUsers'
import type { PasswordFormValues, UserRow } from '../types'
import { passwordSchema } from '../validators/passwordSchema'

type UserPasswordDialogProps = {
  user: UserRow
  onClose: () => void
  onSuccess: () => void
}

const FIELD_ORDER = ['password', 'confirm'] as const

/**
 * `FR-USR-03`: sends `{ password }` to `PUT /users/{id}/password`. The
 * confirmation field never leaves the dialog.
 */
export function UserPasswordDialog({
  user,
  onClose,
  onSuccess,
}: UserPasswordDialogProps) {
  const passwordInputRef = useRef<HTMLInputElement>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const changePassword = useChangeUserPassword()

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirm: '' },
  })

  const passwordField = register('password')

  const submit = handleSubmit(
    async (values) => {
      setFormError(null)

      try {
        await changePassword.mutateAsync({
          id: user.id,
          password: values.password,
        })

        onSuccess()
      } catch (error) {
        const apiError = normalizeApiError(error)

        if (Object.keys(apiError.fields).length > 0) {
          mapApiErrorToForm(apiError, { setError, setFocus }, FIELD_ORDER)
          return
        }

        setFormError(userRequestErrorMessage(error))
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
      title={`Cambiar contraseña de ${user.username}`}
      description={`La nueva contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`}
      isPending={isSubmitting}
      initialFocusRef={passwordInputRef}
      onClose={onClose}
    >
      <form className="mt-4 space-y-4" noValidate onSubmit={submit}>
        {formError ? <Alert>{formError}</Alert> : null}

        <TextField
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...passwordField}
          ref={(element) => {
            passwordField.ref(element)
            passwordInputRef.current = element
          }}
        />

        <TextField
          label="Repite la contraseña"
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
