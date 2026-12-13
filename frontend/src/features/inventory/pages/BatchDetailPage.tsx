import { Link, useParams } from 'react-router'
import { requestErrorMessage } from '../../../shared/api/errors'
import { can } from '../../../shared/auth/permissions'
import { useAuth } from '../../../shared/auth/useAuth'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import {
  useBatchAudit,
  useBatchDetail,
  useBatchRelatedNames,
} from '../hooks/useBatchDetail'
import { mapBatchAudit, mapBatchDetail } from '../mappers'

function parseBatchId(value: string | undefined): number | null {
  if (value === undefined) {
    return null
  }

  const parsed = Number.parseInt(value, 10)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

type DetailRowProps = {
  label: string
  value: string
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="border-b border-line pb-3 last:border-b-0 last:pb-0">
      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium break-words text-ink">{value}</dd>
    </div>
  )
}

const AUDIT_HEADER_CLASS =
  'px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted'

/**
 * FR-INV-05 / FR-INV-06: destination of a successful reception. Shows the
 * batch, its product and supplier, and the admin-only audit trail. Re-audit
 * and deactivate actions are omitted because the backend has no endpoints for
 * them.
 */
export function BatchDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const batchId = parseBatchId(id)
  const batchQuery = useBatchDetail(batchId)
  const batch = batchQuery.data ? mapBatchDetail(batchQuery.data) : null
  const { productName, supplierName } = useBatchRelatedNames(batchQuery.data)

  const canReadAudit = user ? can(user.role, 'reports:read') : false
  const audit = useBatchAudit(
    canReadAudit && batchQuery.data ? batchId : null,
  )
  const auditRows = audit.data ? mapBatchAudit(audit.data) : []

  const backLink = (
    <Link
      to={paths.batches}
      className="inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-ink"
    >
      <span aria-hidden="true">←</span>
      Volver a lotes
    </Link>
  )

  return (
    <section className="space-y-6">
      {backLink}

      {batchId === null ? (
        <div className="rounded-[8px] border border-line bg-surface p-5">
          <Alert>El lote solicitado no existe.</Alert>
          <Link
            to={paths.batches}
            className={cn(buttonVariants(), 'mt-4 h-9 px-3')}
          >
            Volver a lotes
          </Link>
        </div>
      ) : batchQuery.isError ? (
        <div className="rounded-[8px] border border-line bg-surface p-5">
          <Alert>{requestErrorMessage(batchQuery.error)}</Alert>
          <Button
            variant="ghost"
            className="mt-3 h-9 border border-line px-3"
            onClick={() => void batchQuery.refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : batchQuery.isPending || !batch ? (
        <p role="status" className="text-sm text-muted">
          Cargando lote…
        </p>
      ) : (
        <>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Detalle del lote
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-ink">
              Lote {batch.batchNumber ?? `#${batch.id}`}
            </h1>
            <p className="mt-1 text-sm text-muted">
              Recibido el {batch.receivedAt}.
            </p>
          </div>

          <dl className="grid gap-4 rounded-[8px] border border-line bg-surface p-5 sm:grid-cols-2">
            <DetailRow label="Producto" value={productName ?? '—'} />
            <DetailRow label="Proveedor" value={supplierName ?? '—'} />
            <DetailRow label="Vence" value={batch.expiresAt ?? '—'} />
            <DetailRow
              label="Cantidad inicial"
              value={String(batch.initialQuantity)}
            />
            <DetailRow
              label="Disponible"
              value={String(batch.currentQuantity)}
            />
            <DetailRow label="Costo unitario" value={batch.costPrice} />
            <DetailRow label="Precio de venta" value={batch.sellingPrice} />
            <DetailRow label="Notas" value={batch.notes ?? '—'} />
          </dl>

          <section aria-labelledby="batch-audit-title" className="space-y-3">
            <div>
              <h2
                id="batch-audit-title"
                className="text-base font-semibold text-ink"
              >
                Auditoría del lote
              </h2>
              <p className="mt-1 text-sm text-muted">
                Historial cronológico de entradas, salidas y pérdidas
                registradas.
              </p>
            </div>

            {!canReadAudit ? (
              <p className="rounded-[8px] border border-line bg-surface p-4 text-sm text-muted">
                La auditoría está disponible solo para administradores.
              </p>
            ) : audit.isError ? (
              <div className="rounded-[8px] border border-line bg-surface p-4">
                <Alert>{requestErrorMessage(audit.error)}</Alert>
                <Button
                  variant="ghost"
                  className="mt-2 h-8 px-0 text-sm text-palm"
                  onClick={() => void audit.refetch()}
                >
                  Reintentar
                </Button>
              </div>
            ) : audit.isPending ? (
              <p role="status" className="text-sm text-muted">
                Cargando auditoría…
              </p>
            ) : auditRows.length === 0 ? (
              <p className="rounded-[8px] border border-line bg-surface p-4 text-sm text-muted">
                Sin movimientos registrados para este lote.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-[8px] border border-line bg-surface">
                <table className="w-full min-w-[560px] border-collapse text-left">
                  <caption className="sr-only">
                    Auditoría del lote {batch.batchNumber ?? `#${batch.id}`}
                  </caption>
                  <thead>
                    <tr className="bg-paper">
                      <th scope="col" className={AUDIT_HEADER_CLASS}>
                        Fecha
                      </th>
                      <th scope="col" className={AUDIT_HEADER_CLASS}>
                        Tipo
                      </th>
                      <th
                        scope="col"
                        className={cn(AUDIT_HEADER_CLASS, 'text-right')}
                      >
                        Cantidad
                      </th>
                      <th scope="col" className={AUDIT_HEADER_CLASS}>
                        Notas
                      </th>
                      <th
                        scope="col"
                        className={cn(AUDIT_HEADER_CLASS, 'text-right')}
                      >
                        Saldo
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-sm text-ink">
                    {auditRows.map((row) => (
                      <tr key={row.id}>
                        <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted">
                          {row.performedAt}
                        </td>
                        <td className="px-4 py-2.5">{row.typeLabel}</td>
                        <td
                          className={cn(
                            'px-4 py-2.5 text-right font-mono',
                            row.quantity > 0 && 'text-success',
                            row.quantity < 0 && 'text-danger',
                            row.quantity === 0 && 'text-muted',
                          )}
                        >
                          {row.quantityLabel}
                        </td>
                        <td className="px-4 py-2.5 text-muted">
                          {row.notes ?? '—'}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-ink">
                          {row.balanceLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {canReadAudit &&
            !audit.isPending &&
            !audit.isError &&
            auditRows.length > 0 ? (
              <p className="text-xs text-muted">
                Saldo corrido calculado desde la cantidad inicial del lote.
              </p>
            ) : null}
          </section>
        </>
      )}
    </section>
  )
}
