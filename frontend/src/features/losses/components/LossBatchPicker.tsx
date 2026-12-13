import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { formatCount } from '../../../shared/lib/counts'
import type { LossBatchOption } from '../types'

type LossBatchPickerProps = {
  productName: string | null
  batches: readonly LossBatchOption[]
  selectedId: number | null
  onSelect: (batch: LossBatchOption) => void
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  fieldError?: string
}

/**
 * `FR-LOSS-02` + `FR-LOSS-04`: batches of the selected product with their real
 * available stock. The chosen batch is the one the quantity is capped against.
 */
export function LossBatchPicker({
  productName,
  batches,
  selectedId,
  onSelect,
  isPending,
  isError,
  error,
  onRetry,
  fieldError,
}: LossBatchPickerProps) {
  return (
    <section aria-label="Lote de la pérdida" className="space-y-3">
      <div>
        <h2 className="text-sm font-semibold text-ink">Lote</h2>
        <p className="mt-1 text-sm text-muted">
          {productName
            ? `Lotes con stock de ${productName}.`
            : 'Selecciona un producto para consultar sus lotes con stock.'}
        </p>
      </div>

      {fieldError ? (
        <p role="alert" className="text-xs text-danger">
          {fieldError}
        </p>
      ) : null}

      {productName && isPending ? (
        <p role="status" className="text-sm text-muted">
          Buscando lotes…
        </p>
      ) : null}

      {productName && isError ? (
        <div className="space-y-2">
          <Alert>{requestErrorMessage(error)}</Alert>
          <Button
            variant="ghost"
            className="h-8 px-0 text-sm text-palm"
            onClick={onRetry}
          >
            Reintentar
          </Button>
        </div>
      ) : null}

      {productName && !isPending && !isError ? (
        batches.length > 0 ? (
          <ul
            aria-label="Lotes con stock"
            className="divide-y divide-line rounded-[6px] border border-line bg-surface"
          >
            {batches.map((batch) => {
              const label = batch.batchNumber ?? String(batch.id)
              const isSelected = batch.id === selectedId

              return (
                <li
                  key={batch.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Lote {batch.batchNumber ?? '—'}
                    </p>
                    <p className="text-xs text-muted">
                      Vence: {batch.expiresAt}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-ink">
                      {formatCount(batch.availableQuantity)}
                    </p>
                    <p className="text-xs text-muted">disponibles</p>
                  </div>
                  <Button
                    variant="ghost"
                    className="h-8 border border-line px-3 text-sm text-palm"
                    aria-label={
                      isSelected
                        ? `Lote seleccionado ${label}`
                        : `Seleccionar lote ${label}`
                    }
                    aria-pressed={isSelected}
                    onClick={() => onSelect(batch)}
                  >
                    {isSelected ? 'Seleccionado' : 'Seleccionar'}
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">
            No hay lotes con stock disponible para este producto.
          </p>
        )
      ) : null}
    </section>
  )
}
