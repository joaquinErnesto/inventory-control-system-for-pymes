import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { formatMoney } from '../../../shared/lib/money'
import type { SellableBatchRow } from '../types'

type SellableBatchListProps = {
  productName: string | null
  batches: readonly SellableBatchRow[]
  quantitiesInCart: Readonly<Record<number, number>>
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  onAddToSale: (batch: SellableBatchRow) => void
}

/**
 * `FR-SALES-01`: shows the sellable batches returned by
 * `GET /batches?product_id=&has_stock=true`. Stock and unit price are the
 * backend's values; they are not recalculated on the client.
 */
export function SellableBatchList({
  productName,
  batches,
  quantitiesInCart,
  isPending,
  isError,
  error,
  onRetry,
  onAddToSale,
}: SellableBatchListProps) {
  return (
    <section aria-label="Lotes vendibles" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-ink">Lotes vendibles</h2>
        <p className="mt-1 text-sm text-muted">
          {productName
            ? `Lotes con stock de ${productName}.`
            : 'Selecciona un producto para consultar sus lotes con stock.'}
        </p>
      </div>

      {!productName ? (
        <p className="text-sm text-muted">
          El precio unitario y la disponibilidad salen del lote.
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
              const quantityLabel =
                batch.availableQuantity === 1
                  ? '1 disponible'
                  : `${batch.availableQuantity} disponibles`
              const batchLabel = batch.batchNumber ?? String(batch.id)
              const inCart = quantitiesInCart[batch.id] ?? 0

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
                      {quantityLabel}
                    </p>
                    <p className="text-xs text-muted">
                      Precio unitario: {formatMoney(batch.sellingPrice)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    className="h-8 border border-line px-3 text-sm text-palm"
                    aria-label={`Agregar lote ${batchLabel} a la venta`}
                    disabled={inCart >= batch.availableQuantity}
                    onClick={() => onAddToSale(batch)}
                  >
                    {inCart >= batch.availableQuantity ? 'Sin stock' : 'Agregar'}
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
