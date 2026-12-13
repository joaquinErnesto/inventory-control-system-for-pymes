import { Button } from '../../../shared/components/ui/Button'
import { formatMoney } from '../../../shared/lib/money'
import { usePosCart } from '../hooks/usePosCart'
import { calculateCartTotals } from '../totals'
import { PosCheckout } from './PosCheckout'

/**
 * `FR-SALES-02`: the sale shows the unit price that comes from the batch and
 * offers no control to edit it. Quantity can change; price cannot.
 */
export function PosCart() {
  const {
    lines,
    removeLine,
    increaseQuantity,
    decreaseQuantity,
  } = usePosCart()
  const totals = calculateCartTotals(lines)

  return (
    <section aria-label="Carrito de la venta" className="space-y-4">
      <header>
        <h2 className="text-lg font-semibold text-ink">Venta actual</h2>
        <p className="mt-1 text-sm text-muted">
          El precio unitario se toma del lote y es de solo lectura.
        </p>
      </header>

      {lines.length === 0 ? (
        <p className="text-sm text-muted">
          La venta está vacía. Agrega un lote desde el catálogo.
        </p>
      ) : (
        <div className="space-y-3">
          <ul aria-label="Líneas de la venta" className="space-y-3">
            {lines.map((line) => (
              <li
                key={line.batchId}
                className="space-y-2 rounded-[6px] border border-line bg-paper px-3 py-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {line.productName}
                    </p>
                    <p className="text-xs text-muted">
                      Lote {line.batchNumber ?? '—'}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    className="h-8 px-2 text-xs text-danger"
                    aria-label={`Quitar ${line.productName} de la venta`}
                    onClick={() => removeLine(line.batchId)}
                  >
                    Quitar
                  </Button>
                </div>

                <p className="text-sm text-ink">
                  Precio unitario: {formatMoney(line.unitPrice)}
                </p>

                <p className="text-sm text-muted">
                  Subtotal: {formatMoney(totals.subtotalsByBatch[line.batchId])}
                </p>

                {line.quantity >= line.availableQuantity ? (
                  <p className="text-xs text-muted">
                    Máximo disponible en este lote: {line.availableQuantity}.
                  </p>
                ) : null}

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    className="h-8 w-8 border border-line p-0 text-base text-ink"
                    aria-label={`Quitar una unidad de ${line.productName}`}
                    disabled={line.quantity <= 1}
                    onClick={() => decreaseQuantity(line.batchId)}
                  >
                    −
                  </Button>
                  <span
                    role="status"
                    className="min-w-8 text-center text-sm font-medium text-ink"
                    aria-label={`Cantidad de ${line.productName}`}
                  >
                    {line.quantity}
                  </span>
                  <Button
                    variant="ghost"
                    className="h-8 w-8 border border-line p-0 text-base text-ink"
                    aria-label={`Agregar una unidad de ${line.productName}`}
                    disabled={line.quantity >= line.availableQuantity}
                    onClick={() => increaseQuantity(line.batchId)}
                  >
                    +
                  </Button>
                </div>
              </li>
            ))}
          </ul>

          <footer className="flex items-center justify-between border-t border-line pt-3">
            <span className="text-sm font-medium text-ink">Total</span>
            <span className="text-base font-semibold text-ink">
              {formatMoney(totals.total)}
            </span>
          </footer>
        </div>
      )}

      <PosCheckout />
    </section>
  )
}
