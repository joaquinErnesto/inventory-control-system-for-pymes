import { Link, useParams } from 'react-router'
import {
  normalizeApiError,
  requestErrorMessage,
} from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { useSaleReceipt } from '../hooks/useSaleReceipt'

function parseSaleId(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) {
    return null
  }

  const parsed = Number.parseInt(value, 10)

  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

/**
 * `FR-SALES-06` + `FR-SALES-07`: the receipt is rendered from
 * `GET /sales/{id}` only. Customer, cashier, items, subtotal and total are the
 * backend's values, and every action is print-hidden so a printed receipt
 * never shows buttons or navigation.
 */
export function SaleReceiptPage() {
  const { id } = useParams()
  const saleId = parseSaleId(id)
  const receipt = useSaleReceipt(saleId)

  const backLink = (
    <Link
      to={paths.sales}
      className="text-sm text-palm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
    >
      Volver al historial
    </Link>
  )

  if (saleId === null) {
    return (
      <section className="space-y-4">
        <Alert>El recibo solicitado no existe.</Alert>
        {backLink}
      </section>
    )
  }

  if (receipt.isPending) {
    return (
      <p role="status" className="text-sm text-muted">
        Cargando recibo…
      </p>
    )
  }

  if (receipt.isError) {
    const notFound = normalizeApiError(receipt.error).status === 404

    return (
      <section className="space-y-4">
        <Alert>
          {notFound
            ? 'La venta no existe o fue eliminada.'
            : requestErrorMessage(receipt.error)}
        </Alert>

        <div className="flex flex-wrap items-center gap-3">
          {notFound ? null : (
            <Button
              variant="ghost"
              className="h-8 border border-line px-3"
              onClick={() => void receipt.refetch()}
            >
              Reintentar
            </Button>
          )}
          {backLink}
        </div>
      </section>
    )
  }

  const sale = receipt.data

  if (!sale) {
    return null
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          to={paths.pos}
          className={cn(buttonVariants({ variant: 'primary' }), 'px-4')}
        >
          Nueva venta
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          {backLink}
          <Button
            variant="ghost"
            className="h-9 border border-line px-3"
            onClick={() => window.print()}
          >
            Imprimir recibo
          </Button>
        </div>
      </div>

      <article
        aria-label={`Recibo de venta ${sale.folio}`}
        className="space-y-6 rounded-[8px] border border-line bg-surface p-6 text-ink print:rounded-none print:border-0 print:bg-white print:p-0 print:text-black"
      >
        <header className="space-y-1 border-b border-line pb-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted print:text-black">
            Baracoa Inventario
          </p>
          <h1 className="text-xl font-semibold">Recibo de venta {sale.folio}</h1>
          <p className="text-sm text-muted print:text-black">{sale.soldAt}</p>
        </header>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wider text-muted print:text-black">
              Cliente
            </dt>
            <dd className="text-ink print:text-black">{sale.customer}</dd>
          </div>

          <div>
            <dt className="text-xs uppercase tracking-wider text-muted print:text-black">
              Cajero
            </dt>
            <dd className="text-ink print:text-black">{sale.cashier}</dd>
          </div>

          <div>
            <dt className="text-xs uppercase tracking-wider text-muted print:text-black">
              Método de pago
            </dt>
            <dd className="text-ink print:text-black">{sale.paymentMethod}</dd>
          </div>

          <div>
            <dt className="text-xs uppercase tracking-wider text-muted print:text-black">
              Estado del pago
            </dt>
            <dd className="text-ink print:text-black">{sale.paymentStatus}</dd>
          </div>
        </dl>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Artículos del recibo de venta {sale.folio}
            </caption>

            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Producto
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Lote
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  Cant.
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">
                  Precio
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Subtotal
                </th>
              </tr>
            </thead>

            <tbody>
              {sale.lines.map((line) => (
                <tr
                  key={`${line.productId}-${line.batchId}`}
                  className="border-b border-line/60 print:border-black"
                >
                  <td className="py-2 pr-3">{line.productName}</td>
                  <td className="py-2 pr-3 font-mono text-xs">
                    {line.batchLabel}
                  </td>
                  <td className="py-2 pr-3 text-right">{line.quantity}</td>
                  <td className="py-2 pr-3 text-right">{line.unitPrice}</td>
                  <td className="py-2 text-right">{line.subtotal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="space-y-1 border-t border-line pt-4 text-sm print:border-black">
          <div className="flex items-center justify-between">
            <span className="text-muted print:text-black">Subtotal</span>
            <span className="text-ink print:text-black">{sale.subtotal}</span>
          </div>

          <div className="flex items-center justify-between text-base font-semibold">
            <span>Total</span>
            <span>{sale.total}</span>
          </div>
        </footer>
      </article>
    </section>
  )
}
