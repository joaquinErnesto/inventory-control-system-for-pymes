import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { normalizeApiError } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { EMPTY_CUSTOMER_FORM } from '../constants'
import { customerRequestErrorMessage } from '../errors'
import { useCreateCustomer } from '../hooks/useCustomers'
import { mapCustomerToSummary } from '../mappers'
import type { CustomerFormValues, CustomerSummary } from '../types'
import { customerSchema } from '../validators/customerSchema'

type OccasionalCustomerFormProps = {
  onCreated: (customer: CustomerSummary) => void
  onCancel: () => void
}

const FIELD_ORDER = ['name', 'identification_number', 'phone'] as const

/**
 * `FR-CUST-02`: creates a minimal customer inline so the sale flow never has to
 * leave the screen. The full form remains available in the customer directory.
 */
export function OccasionalCustomerForm({
  onCreated,
  onCancel,
}: OccasionalCustomerFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const createCustomer = useCreateCustomer()

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: EMPTY_CUSTOMER_FORM,
  })

  const nameField = register('name')

  const submit = handleSubmit(
    async (values) => {
      setFormError(null)

      try {
        const created = await createCustomer.mutateAsync(values)
        onCreated(mapCustomerToSummary(created))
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

  return (
    <form
      aria-label="Nuevo cliente ocasional"
      className="space-y-3 rounded-[6px] border border-line bg-paper/40 p-3"
      noValidate
      onSubmit={submit}
    >
      {formError ? <Alert>{formError}</Alert> : null}

      <TextField
        label="Nombre del cliente"
        placeholder="Nombre y apellidos"
        maxLength={150}
        error={errors.name?.message}
        {...nameField}
      />

      <div className="grid gap-3 sm:grid-cols-2">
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
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          className="h-8 border border-line px-3 text-sm"
          disabled={isSubmitting}
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          className="h-8 px-3 text-sm"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? 'Creando…' : 'Crear y asignar'}
        </Button>
      </div>
    </form>
  )
}
