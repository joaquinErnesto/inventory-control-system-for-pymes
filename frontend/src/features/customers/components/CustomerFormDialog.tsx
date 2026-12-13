import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { normalizeApiError } from '../../../shared/api/errors'
import { Dialog } from '../../../shared/components/dialog/Dialog'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextareaField } from '../../../shared/components/form/TextareaField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { customerRequestErrorMessage } from '../errors'
import type { CustomerFormValues } from '../types'
import { customerSchema } from '../validators/customerSchema'

type CustomerFormDialogProps = {
  mode: 'create' | 'edit'
  defaultValues: CustomerFormValues
  onSubmit: (values: CustomerFormValues) => Promise<void>
  onCancel: () => void
}

const FIELD_ORDER = [
  'name',
  'identification_number',
  'phone',
  'email',
  'address',
] as const

export function CustomerFormDialog({
  mode,
  defaultValues,
  onSubmit,
  onCancel,
}: CustomerFormDialogProps) {
  const nameInputRef = useRef<HTMLInputElement>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues,
  })

  const nameField = register('name')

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

        setFormError(customerRequestErrorMessage(error))
      }
    },
    (formErrors) => {
      const firstInvalid = FIELD_ORDER.find((field) => formErrors[field])

      if (firstInvalid) {
        setFocus(firstInvalid)
      }
    },
  )

  const title = mode === 'create' ? 'Nuevo cliente' : 'Editar cliente'

  return (
    <Dialog
      title={title}
      description="Los clientes registrados permiten asociar ventas a una cuenta."
      isPending={isSubmitting}
      initialFocusRef={nameInputRef}
      onClose={onCancel}
    >
      <form className="mt-4 space-y-4" noValidate onSubmit={submit}>
        {formError ? <Alert>{formError}</Alert> : null}

        <TextField
          label="Nombre"
          placeholder="Nombre y apellidos"
          maxLength={150}
          error={errors.name?.message}
          {...nameField}
          ref={(element) => {
            nameField.ref(element)
            nameInputRef.current = element
          }}
        />

        <TextField
          label="Identificación"
          placeholder="Opcional"
          maxLength={50}
          className="font-mono"
          error={errors.identification_number?.message}
          {...register('identification_number')}
        />

        <TextField
          label="Teléfono"
          type="tel"
          placeholder="Opcional"
          maxLength={50}
          className="font-mono"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <TextField
          label="Correo electrónico"
          type="email"
          placeholder="Opcional"
          maxLength={100}
          error={errors.email?.message}
          {...register('email')}
        />

        <TextareaField
          label="Dirección"
          placeholder="Opcional"
          error={errors.address?.message}
          {...register('address')}
        />

        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Button
            variant="ghost"
            className="h-9 border border-line px-3"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
            {isSubmitting
              ? 'Guardando…'
              : mode === 'create'
                ? 'Crear cliente'
                : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
