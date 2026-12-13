import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, type Path } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { normalizeApiError } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextareaField } from '../../../shared/components/form/TextareaField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import {
  batchDetailPath,
  paths,
} from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { EMPTY_RECEIVE_FORM } from '../constants'
import { inventoryRequestErrorMessage } from '../errors'
import { useReceiveBatch } from '../hooks/useReceiveBatch'
import { mapReceiveSummary } from '../mappers'
import type { CatalogOption, ReceiveBatchFormValues } from '../types'
import { receiveBatchSchema } from '../validators/receiveBatchSchema'
import { ProductPicker } from './ProductPicker'
import { ReceiveSummary } from './ReceiveSummary'
import { SupplierPicker } from './SupplierPicker'

const FIELD_ORDER: readonly Path<ReceiveBatchFormValues>[] = [
  'initial_quantity',
  'cost_price',
  'selling_price',
  'batch_number',
  'expiration_date',
]

export function ReceiveBatchForm() {
  const [selectedProduct, setSelectedProduct] = useState<CatalogOption | null>(
    null,
  )
  const [selectedSupplier, setSelectedSupplier] =
    useState<CatalogOption | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const navigate = useNavigate()
  const receiveBatch = useReceiveBatch()

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReceiveBatchFormValues>({
    resolver: zodResolver(receiveBatchSchema),
    defaultValues: { ...EMPTY_RECEIVE_FORM },
  })

  // FR-INV-04 requires `watch()`; the React Compiler skips memoizing this form.
  // eslint-disable-next-line react-hooks/incompatible-library
  const [quantity, costPrice, sellingPrice] = watch([
    'initial_quantity',
    'cost_price',
    'selling_price',
  ])

  const summary = mapReceiveSummary({
    initial_quantity: quantity,
    cost_price: costPrice,
    selling_price: sellingPrice,
  })

  function handleProductChange(product: CatalogOption | null) {
    setSelectedProduct(product)
    setValue('product_id', product ? String(product.id) : '', {
      shouldValidate: true,
    })
  }

  function handleSupplierChange(supplier: CatalogOption | null) {
    setSelectedSupplier(supplier)
    setValue('supplier_id', supplier ? String(supplier.id) : '', {
      shouldValidate: true,
    })
  }

  const submit = handleSubmit(
    async (values) => {
      setFormError(null)

      try {
        const batch = await receiveBatch.mutateAsync(values)

        // FR-INV-05: invalidation runs in the mutation's `onSuccess`, so the
        // detail route loads fresh batch data when it mounts.
        navigate(batchDetailPath(batch.id))
      } catch (error) {
        const apiError = normalizeApiError(error)

        if (Object.keys(apiError.fields).length > 0) {
          mapApiErrorToForm(apiError, { setError, setFocus }, FIELD_ORDER)
          return
        }

        setFormError(inventoryRequestErrorMessage(error))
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
    <form className="space-y-6" noValidate onSubmit={submit}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {formError ? <Alert>{formError}</Alert> : null}

          <ProductPicker
            value={selectedProduct}
            onChange={handleProductChange}
            error={errors.product_id?.message}
          />

          <SupplierPicker
            value={selectedSupplier}
            onChange={handleSupplierChange}
            error={errors.supplier_id?.message}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Número de lote"
              placeholder="Opcional"
              maxLength={50}
              error={errors.batch_number?.message}
              {...register('batch_number')}
            />

            <TextField
              label="Cantidad inicial"
              placeholder="0"
              inputMode="numeric"
              autoComplete="off"
              error={errors.initial_quantity?.message}
              {...register('initial_quantity')}
            />

            <TextField
              label="Costo unitario (CUP)"
              placeholder="0.00"
              inputMode="decimal"
              autoComplete="off"
              error={errors.cost_price?.message}
              {...register('cost_price')}
            />

            <TextField
              label="Precio de venta (CUP)"
              placeholder="0.00"
              inputMode="decimal"
              autoComplete="off"
              error={errors.selling_price?.message}
              {...register('selling_price')}
            />

            <TextField
              label="Fecha de vencimiento"
              type="date"
              error={errors.expiration_date?.message}
              {...register('expiration_date')}
            />

            <div className="sm:col-span-2">
              <TextareaField
                label="Notas de recepción"
                rows={3}
                placeholder="Factura, transporte o incidencias de la entrada"
                error={errors.notes?.message}
                {...register('notes')}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" className="h-10 px-4" disabled={isSubmitting}>
              {isSubmitting ? 'Registrando…' : 'Registrar entrada'}
            </Button>

            <Link
              to={paths.batches}
              className={cn(
                buttonVariants({ variant: 'ghost' }),
                'h-10 border border-line px-4',
              )}
            >
              Cancelar
            </Link>
          </div>
        </div>

        <ReceiveSummary
          productName={selectedProduct?.name ?? null}
          summary={summary}
        />
      </div>
    </form>
  )
}
