import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { normalizeApiError } from '../../../shared/api/errors'
import { Dialog } from '../../../shared/components/dialog/Dialog'
import { Alert } from '../../../shared/components/feedback/Alert'
import { CheckboxField } from '../../../shared/components/form/CheckboxField'
import { TextareaField } from '../../../shared/components/form/TextareaField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { supplierRequestErrorMessage } from '../errors'
import type { SupplierFormValues } from '../types'
import { supplierSchema } from '../validators/supplierSchema'

type SupplierFormDialogProps = {
  mode: 'create' | 'edit'
  defaultValues: SupplierFormValues
  onSubmit: (values: SupplierFormValues) => Promise<void>
  onCancel: () => void
}

const FIELD_ORDER = [
  'name',
  'contact_person',
  'phone',
  'email',
  'address',
  'is_active',
] as const

export function SupplierFormDialog({
  mode,
  defaultValues,
  onSubmit,
  onCancel,
}: SupplierFormDialogProps) {
  const nameInputRef = useRef<HTMLInputElement>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierSchema),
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

        setFormError(supplierRequestErrorMessage(error))
      }
    },
    (formErrors) => {
      const firstInvalid = FIELD_ORDER.find((field) => formErrors[field])

      if (firstInvalid) {
        setFocus(firstInvalid)
      }
    },
  )

  const title = mode === 'create' ? 'Nuevo proveedor' : 'Editar proveedor'

  return (
    <Dialog
      title={title}
      description="Los proveedores identifican el origen de los lotes recibidos."
      isPending={isSubmitting}
      initialFocusRef={nameInputRef}
      onClose={onCancel}
    >
      <form className="mt-4 space-y-4" noValidate onSubmit={submit}>
        {formError ? <Alert>{formError}</Alert> : null}

        <TextField
          label="Nombre"
          placeholder="Nombre de la empresa"
          maxLength={150}
          error={errors.name?.message}
          {...nameField}
          ref={(element) => {
            nameField.ref(element)
            nameInputRef.current = element
          }}
        />

        <TextField
          label="Persona de contacto"
          placeholder="Opcional"
          maxLength={100}
          error={errors.contact_person?.message}
          {...register('contact_person')}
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
          maxLength={254}
          error={errors.email?.message}
          {...register('email')}
        />

        <TextareaField
          label="Dirección"
          placeholder="Opcional"
          error={errors.address?.message}
          {...register('address')}
        />

        <CheckboxField
          label="Proveedor activo"
          description="Los proveedores inactivos se ocultan al recibir inventario."
          error={errors.is_active?.message}
          {...register('is_active')}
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
                ? 'Crear proveedor'
                : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
