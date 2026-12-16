import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, type Path } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { normalizeApiError } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { SelectField } from '../../../shared/components/form/SelectField'
import { TextareaField } from '../../../shared/components/form/TextareaField'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { LOSS_REASON_LABELS } from '../../../shared/constants/enums'
import { paths } from '../../../shared/constants/navigation'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import { cn } from '../../../shared/lib/cn'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import {
  EMPTY_LOSS_FORM,
  LOSS_NOTES_MAX_LENGTH,
  LOSS_REASONS,
  LOSS_SEARCH_DEBOUNCE_MS,
  isLossReason,
} from '../constants'
import { lossRequestErrorMessage } from '../errors'
import { useCreateLoss } from '../hooks/useCreateLoss'
import { useLossBatches, useLossProductSearch } from '../hooks/useLossPickers'
import type {
  LossBatchOption,
  LossFormValues,
  LossPayload,
  LossProductOption,
} from '../types'
import { lossSchema } from '../validators/lossSchema'
import { LossBatchPicker } from './LossBatchPicker'
import { LossProductPicker } from './LossProductPicker'

const FIELD_ORDER: readonly Path<LossFormValues>[] = [
  'batch_id',
  'quantity_lost',
  'reason',
  'notes',
]

type LossPrefill = {
  product: LossProductOption | null
  batchId: number | null
}

function parsePositiveInt(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) {
    return null
  }

  const parsed = Number.parseInt(value, 10)

  return parsed > 0 ? parsed : null
}

/**
 * `FR-REP-03` + B4: the expiring report opens the loss form with the batch
 * and product IDs and the backend product name as query parameters. They are
 * user-visible query state, not invented data; invalid params are ignored.
 */
function readLossPrefill(searchParams: URLSearchParams): LossPrefill {
  const productId = parsePositiveInt(searchParams.get('product_id'))
  const productName = searchParams.get('product_name')?.trim() ?? ''
  const batchId = parsePositiveInt(searchParams.get('batch_id'))

  if (productId === null || productName.length === 0 || batchId === null) {
    return { product: null, batchId: null }
  }

  return {
    product: { id: productId, name: productName, detail: null },
    batchId,
  }
}

/**
 * `FR-LOSS-02`: product and batch search plus `POST /losses` with exactly
 * `{ batch_id, quantity_lost, reason, notes }`. `FR-LOSS-04` caps the quantity
 * against the selected batch stock and shows the backend error when it still
 * rejects the loss.
 */
export function LossForm() {
  const [searchParams] = useSearchParams()
  const [prefill] = useState(() => readLossPrefill(searchParams))
  const initialBatchId =
    prefill.product && prefill.batchId ? String(prefill.batchId) : ''
  const [prefillActive, setPrefillActive] = useState(initialBatchId !== '')
  const [query, setQuery] = useState('')
  const [selectedProduct, setSelectedProduct] =
    useState<LossProductOption | null>(prefill.product)
  const [selectedBatch, setSelectedBatch] = useState<LossBatchOption | null>(
    null,
  )
  const [formError, setFormError] = useState<string | null>(null)

  const navigate = useNavigate()
  const createLoss = useCreateLoss()

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LossFormValues>({
    resolver: zodResolver(lossSchema),
    defaultValues: { ...EMPTY_LOSS_FORM, batch_id: initialBatchId },
  })

  // The stock cap depends on the current quantity, so the value is watched.
  // eslint-disable-next-line react-hooks/incompatible-library
  const quantity = watch('quantity_lost')

  const debouncedQuery = useDebouncedValue(query.trim(), LOSS_SEARCH_DEBOUNCE_MS)
  const isSearching = debouncedQuery.length > 0

  const products = useLossProductSearch(debouncedQuery)
  const batches = useLossBatches(selectedProduct?.id ?? null)

  const prefilledBatch =
    prefillActive &&
    prefill.batchId !== null &&
    prefill.product !== null &&
    selectedProduct?.id === prefill.product.id
      ? (batches.data?.find((batch) => batch.id === prefill.batchId) ?? null)
      : null
  const activeBatch = selectedBatch ?? prefilledBatch

  const parsedQuantity = /^\d+$/.test(quantity)
    ? Number.parseInt(quantity, 10)
    : 0
  const exceedsStock =
    activeBatch !== null && parsedQuantity > activeBatch.availableQuantity

  function handleQueryChange(value: string) {
    setQuery(value)

    if (value.trim().length > 0 && selectedProduct) {
      setSelectedProduct(null)
      setSelectedBatch(null)
      setPrefillActive(false)
      setValue('batch_id', '')
    }
  }

  function handleSelectProduct(product: LossProductOption) {
    setSelectedProduct(product)
    setSelectedBatch(null)
    setPrefillActive(false)
    setValue('batch_id', '', { shouldValidate: false })
    setQuery('')
  }

  function handleClearProduct() {
    setSelectedProduct(null)
    setSelectedBatch(null)
    setPrefillActive(false)
    setValue('batch_id', '', { shouldValidate: true })
  }

  function handleSelectBatch(batch: LossBatchOption) {
    setSelectedBatch(batch)
    setValue('batch_id', String(batch.id), { shouldValidate: true })
  }

  const submit = handleSubmit(
    async (values) => {
      setFormError(null)

      if (!isLossReason(values.reason)) {
        setError('reason', {
          type: 'validate',
          message: 'Selecciona un motivo válido.',
        })
        setFocus('reason')
        return
      }

      const quantityLost = Number.parseInt(values.quantity_lost, 10)

      if (activeBatch && quantityLost > activeBatch.availableQuantity) {
        setError('quantity_lost', {
          type: 'validate',
          message: `La cantidad no puede superar las ${activeBatch.availableQuantity} unidades disponibles del lote.`,
        })
        setFocus('quantity_lost')
        return
      }

      const payload: LossPayload = {
        batch_id: Number.parseInt(values.batch_id, 10),
        quantity_lost: quantityLost,
        reason: values.reason,
        notes: values.notes.trim() || null,
      }

      try {
        await createLoss.mutateAsync(payload)

        // Invalidation runs in the mutation's `onSuccess`; the list reloads.
        navigate(paths.losses)
      } catch (error) {
        const apiError = normalizeApiError(error)

        if (Object.keys(apiError.fields).length > 0) {
          mapApiErrorToForm(apiError, { setError, setFocus }, FIELD_ORDER)
          return
        }

        setFormError(lossRequestErrorMessage(error))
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
      {/* Registers `batch_id` so validation and focus target a real field. */}
      <input type="hidden" {...register('batch_id')} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <LossProductPicker
            query={query}
            onQueryChange={handleQueryChange}
            options={products.data ?? []}
            selected={selectedProduct}
            onSelect={handleSelectProduct}
            onClear={handleClearProduct}
            isSearching={isSearching}
            isPending={products.isPending}
            isError={products.isError}
            error={products.error}
            onRetry={() => void products.refetch()}
          />

          <LossBatchPicker
            productName={selectedProduct?.name ?? null}
            batches={batches.data ?? []}
            selectedId={activeBatch?.id ?? null}
            onSelect={handleSelectBatch}
            isPending={batches.isPending}
            isError={batches.isError}
            error={batches.error}
            onRetry={() => void batches.refetch()}
            fieldError={errors.batch_id?.message}
          />
        </div>

        <section
          aria-label="Datos de la pérdida"
          className="space-y-4 rounded-[8px] border border-line bg-surface p-4"
        >
          <h2 className="text-sm font-semibold text-ink">Datos de la pérdida</h2>

          {formError ? <Alert>{formError}</Alert> : null}

          <p className="text-sm text-muted">
            {activeBatch
              ? `Lote ${activeBatch.batchNumber ?? '—'} · ${activeBatch.availableQuantity} unidades disponibles.`
              : 'Selecciona un lote para conocer su stock disponible.'}
          </p>

          <TextField
            label="Cantidad perdida"
            placeholder="0"
            inputMode="numeric"
            autoComplete="off"
            error={errors.quantity_lost?.message}
            {...register('quantity_lost')}
          />

          {exceedsStock && !errors.quantity_lost ? (
            <p role="alert" className="text-xs text-danger">
              La cantidad supera las {activeBatch?.availableQuantity} unidades
              disponibles del lote.
            </p>
          ) : null}

          <SelectField label="Motivo" error={errors.reason?.message} {...register('reason')}>
            <option value="">Selecciona un motivo</option>
            {LOSS_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {LOSS_REASON_LABELS[reason]}
              </option>
            ))}
          </SelectField>

          <TextareaField
            label="Notas"
            rows={3}
            maxLength={LOSS_NOTES_MAX_LENGTH}
            placeholder="Detalle de la pérdida (opcional)"
            error={errors.notes?.message}
            {...register('notes')}
          />

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              className="h-10 px-4"
              disabled={isSubmitting || exceedsStock}
            >
              {isSubmitting ? 'Registrando…' : 'Registrar pérdida'}
            </Button>

            <Link
              to={paths.losses}
              className={cn(
                buttonVariants({ variant: 'ghost' }),
                'h-10 border border-line px-4',
              )}
            >
              Cancelar
            </Link>
          </div>
        </section>
      </div>
    </form>
  )
}
