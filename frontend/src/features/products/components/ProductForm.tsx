import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { normalizeApiError } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { CheckboxField } from '../../../shared/components/form/CheckboxField'
import { SelectField } from '../../../shared/components/form/SelectField'
import { TextareaField } from '../../../shared/components/form/TextareaField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { UNIT_LABELS } from '../../../shared/constants/enums'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { productRequestErrorMessage } from '../errors'
import type { CategoryDto, ProductFormValues } from '../types'
import { productSchema } from '../validators/productSchema'

type ProductFormProps = {
  mode: 'create' | 'edit'
  defaultValues: ProductFormValues
  categories: readonly CategoryDto[]
  onSubmit: (values: ProductFormValues) => Promise<void>
}

const FIELD_ORDER = [
  'name',
  'category_id',
  'unit_of_measure',
  'base_price',
  'min_stock_threshold',
  'sku_or_barcode',
  'description',
  'is_active',
] as const

export function ProductForm({
  mode,
  defaultValues,
  categories,
  onSubmit,
}: ProductFormProps) {
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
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

        setFormError(productRequestErrorMessage(error))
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
            label="Nombre"
            placeholder="Nombre del producto"
            error={errors.name?.message}
            {...register('name')}
          />
        </div>

        <SelectField
          label="Categoría"
          error={errors.category_id?.message}
          {...register('category_id')}
        >
          <option value="">Selecciona una categoría</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </SelectField>

        <SelectField
          label="Unidad de medida"
          error={errors.unit_of_measure?.message}
          {...register('unit_of_measure')}
        >
          {Object.entries(UNIT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>

        <TextField
          label="Precio base (CUP)"
          inputMode="decimal"
          placeholder="0.00"
          className="font-mono"
          error={errors.base_price?.message}
          {...register('base_price')}
        />

        <TextField
          label="Mínimo de existencias"
          inputMode="numeric"
          placeholder="0"
          className="font-mono"
          error={errors.min_stock_threshold?.message}
          {...register('min_stock_threshold')}
        />

        <div className="sm:col-span-2">
          <TextField
            label="SKU o código de barras"
            placeholder="Opcional"
            className="font-mono"
            error={errors.sku_or_barcode?.message}
            {...register('sku_or_barcode')}
          />
        </div>

        <div className="sm:col-span-2">
          <CheckboxField
            label="Producto activo"
            description="Los productos inactivos no aparecen en la búsqueda del punto de venta."
            error={errors.is_active?.message}
            {...register('is_active')}
          />
        </div>

        <div className="sm:col-span-2">
          <TextareaField
            label="Descripción"
            placeholder="Opcional"
            error={errors.description?.message}
            {...register('description')}
          />
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <Link
          to={paths.products}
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
              ? 'Crear producto'
              : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  )
}
