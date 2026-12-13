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
import { categoryRequestErrorMessage } from '../errors'
import type { CategoryFormValues } from '../types'
import { categorySchema } from '../validators/categorySchema'

type CategoryFormDialogProps = {
  mode: 'create' | 'edit'
  defaultValues: CategoryFormValues
  onSubmit: (values: CategoryFormValues) => Promise<void>
  onCancel: () => void
}

const FIELD_ORDER = ['name', 'description'] as const

export function CategoryFormDialog({
  mode,
  defaultValues,
  onSubmit,
  onCancel,
}: CategoryFormDialogProps) {
  const nameInputRef = useRef<HTMLInputElement>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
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

        setFormError(categoryRequestErrorMessage(error))
      }
    },
    (formErrors) => {
      const firstInvalid = FIELD_ORDER.find((field) => formErrors[field])

      if (firstInvalid) {
        setFocus(firstInvalid)
      }
    },
  )

  const title = mode === 'create' ? 'Nueva categoría' : 'Editar categoría'

  return (
    <Dialog
      title={title}
      description="Las categorías agrupan productos del catálogo."
      isPending={isSubmitting}
      initialFocusRef={nameInputRef}
      onClose={onCancel}
    >
      <form
        className="mt-4 space-y-4"
        noValidate
        onSubmit={submit}
      >
        {formError ? <Alert>{formError}</Alert> : null}

        <TextField
          label="Nombre"
          placeholder="Nombre de la categoría"
          error={errors.name?.message}
          {...nameField}
          ref={(element) => {
            nameField.ref(element)
            nameInputRef.current = element
          }}
        />

        <TextareaField
          label="Descripción"
          placeholder="Opcional"
          error={errors.description?.message}
          {...register('description')}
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
                ? 'Crear categoría'
                : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
