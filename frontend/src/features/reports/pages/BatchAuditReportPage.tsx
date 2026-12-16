import { Link, useParams } from 'react-router'
import { DataTable } from '../../../shared/components/data-table/DataTable'
import { Alert } from '../../../shared/components/feedback/Alert'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { BATCH_AUDIT_COLUMNS } from '../components/batchAuditColumns'
import { useBatchAuditReport } from '../hooks/useBatchAuditReport'
import { mapBatchAuditReport } from '../mappers'
import { REPORT_SORT, noopSort, reportPagination } from '../table'

function parseBatchId(value: string | undefined): number | null {
  if (value === undefined) {
    return null
  }

  const parsed = Number.parseInt(value, 10)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

type FactProps = {
  label: string
  value: string
}

function Fact({ label, value }: FactProps) {
  return (
    <div className="rounded-[8px] border border-line bg-surface p-4">
      <dt className="font-mono text-[11px] uppercase tracking-wider text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium break-words text-ink">{value}</dd>
    </div>
  )
}

/**
 * `FR-REP-07`: fourth report required by SA-10. The endpoint is admin-only and
 * needs a batch ID, so this screen renders the selected batch trail and its
 * running balance; the picker lives at `/reports/batch-audit`.
 */
export function BatchAuditReportPage() {
  const { id } = useParams()
  const batchId = parseBatchId(id)
  const report = useBatchAuditReport(batchId)
  const batch = report.data
  const rows = batch ? mapBatchAuditReport(batch) : []
  const batchLabel = batch ? batch.batch_number ?? `#${batch.batch_id}` : null

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <Link
          to={paths.reportsBatchAudit}
          className="text-sm text-palm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
        >
          Elegir otro lote
        </Link>

        <h1 className="text-2xl font-semibold text-ink">
          {batchLabel ? `Auditoría del lote ${batchLabel}` : 'Auditoría de lote'}
        </h1>
        <p className="text-sm text-muted">
          {batch
            ? `Movimientos registrados de ${batch.product_name}.`
            : 'Historial completo de un lote y su saldo.'}
        </p>
      </header>

      {batchId === null ? (
        <div className="rounded-[8px] border border-line bg-surface p-5">
          <Alert>El lote solicitado no existe.</Alert>
          <Link
            to={paths.reportsBatchAudit}
            className={cn(buttonVariants(), 'mt-4 h-9 px-3')}
          >
            Elegir un lote
          </Link>
        </div>
      ) : (
        <>
          {batch ? (
            <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Fact label="Producto" value={batch.product_name} />
              <Fact
                label="Cantidad inicial"
                value={String(batch.initial_quantity)}
              />
              <Fact
                label="Disponible"
                value={String(batch.current_quantity)}
              />
              <Fact
                label="Movimientos"
                value={String(batch.audit_trail.length)}
              />
            </dl>
          ) : null}

          <DataTable
            caption={
              batchLabel
                ? `Auditoría del lote ${batchLabel}`
                : 'Auditoría del lote'
            }
            columns={BATCH_AUDIT_COLUMNS}
            rows={rows}
            getRowId={(row) => row.id}
            isLoading={report.isPending}
            isError={report.isError}
            error={report.error}
            onRetry={() => void report.refetch()}
            emptyTitle="Sin movimientos registrados para este lote."
            emptyDescription="El lote existe, pero todavía no tiene entradas ni salidas."
            sort={REPORT_SORT}
            onSort={noopSort}
            pagination={reportPagination(rows.length)}
            onPageChange={noopSort}
          />

          {rows.length > 0 ? (
            <p className="text-xs text-muted">
              Saldo corrido calculado desde la cantidad inicial del lote.
            </p>
          ) : null}
        </>
      )}
    </section>
  )
}
