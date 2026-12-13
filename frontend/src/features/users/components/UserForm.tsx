import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { normalizeApiError } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { SelectField } from '../../../shared/components/form/SelectField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { ROLE_LABELS } from '../../../shared/constants/enums'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { USER_ROLES } from '../constants'
import {
  isDuplicateUsernameError,
  userRequestErrorMessage,
} from '../errors'
import type { UserFormValues } from '../types'
import { userFormSchema } from '../validators/userSchema'

type UserFormProps = {
  mode: 'create' | 'edit'
  defaultValues: UserFormValues
  onSubmit: (values: UserFormValues) => Promise<void>
}

const FIELD_ORDER = ['username', 'password', 'role'] as const

/**
 * `FR-USR-02`: create and edit share one form. The password is only rendered
 * and validated when the account is being created; the role is limited to
 * `admin` and `employee`.
 */
export function UserForm({ mode, defaultValues, onSubmit }: UserFormProps) {
  const [formError, setFormError] = useState<string | null>(null)

  const resolver = useMemo(() => zodResolver(userFormSchema(mode)), [mode])

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver,
    defaultValues,
  })

  const submit = handleSubmit(
    async (values) => {
      setFormError(null)

      try {
        await onSubmit(values)
      } catch (error) {
        const apiError = normalizeApiError(error)

        if (Object.keys(apiError.fields).length > 0) {
          mapApiErrorToForm(apiError, { setError, setFocus }, FIELD_ORDER)
          return
        }

        if (isDuplicateUsernameError(error)) {
          setError('username', {
            type: 'server',
            message: userRequestErrorMessage(error),
          })
          setFocus('username')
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
    <form className="space-y-5" noValidate onSubmit={submit}>
      {formError ? <Alert>{formError}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <TextField
            label="Usuario"
            placeholder="Nombre de usuario"
            autoComplete="off"
            className="font-mono"
            error={errors.username?.message}
            {...register('username')}
          />
        </div>

        <SelectField label="Rol" error={errors.role?.message} {...register('role')}>
          {USER_ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </SelectField>

        {mode === 'create' ? (
          <TextField
            label="Contraseña"
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            error={errors.password?.message}
            {...register('password')}
          />
        ) : null}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Link
          to={paths.users}
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            'h-9 border border-line px-3',
          )}
        >
          Cancelar
        </Link>
        <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting
            ? 'Guardando…'
            : mode === 'create'
              ? 'Crear usuario'
              : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  )
}
