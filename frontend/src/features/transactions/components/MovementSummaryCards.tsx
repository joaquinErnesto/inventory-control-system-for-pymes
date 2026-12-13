import { requestErrorMessage } from '../../../shared/api/errors'
import { useAuth } from '../../../shared/auth/useAuth'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import { formatCount } from '../../../shared/lib/counts'
import { cn } from '../../../shared/lib/cn'
import { useTransactionSummary } from '../hooks/useTransactionSummary'

function SummarySkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[108px] animate-pulse rounded-[8px] border border-line bg-surface"
    />
  )
}

/**
 * FR-MOV-04: mirrors `GET /inventory-transactions/summary/overview`. The
 * backend already limits an employee to their own transactions, so the cards
 * only render the response and never recompute totals from the current page.
 */
export function MovementSummaryCards() {
  const { user } = useAuth()
  const summary = useTransactionSummary()
  const isAdmin = user?.role === 'admin'

  const totalLabel =
    summary.data?.total === 1
      ? '1 movimiento en total'
      : `${formatCount(summary.data?.total)} movimientos en total`

  return (
    <section aria-label="Resumen de movimientos" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-ink">
          {isAdmin ? 'Resumen general' : 'Tus totales'}
        </h2>
        {summary.data ? (
          <p className="text-sm text-muted">{totalLabel}</p>
        ) : null}
      </div>

      {summary.isPending ? (
        <div
          aria-busy="true"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <SummarySkeleton />
          <SummarySkeleton />
          <SummarySkeleton />
          <SummarySkeleton />
        </div>
      ) : null}

      {summary.isError ? (
        <div className="space-y-2">
          <Alert>{requestErrorMessage(summary.error)}</Alert>
          <Button
            variant="ghost"
            className="h-8 px-0 text-sm text-palm"
            onClick={() => void summary.refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : null}

      {summary.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Entradas"
            value={summary.data.incoming}
            icon="south_east"
            tone="text-success"
            hint="Movimientos de entrada"
          />
          <SummaryCard
            label="Salidas"
            value={summary.data.outgoing}
            icon="north_east"
            tone="text-sky"
            hint="Movimientos de salida"
          />
          <SummaryCard
            label="Pérdidas"
            value={summary.data.losses}
            icon="warning"
            tone="text-danger"
            hint="Salidas registradas como pérdida"
          />
          <SummaryCard
            label="Ajustes"
            value={summary.data.adjustments}
            icon="tune"
            tone="text-muted"
            hint="Correcciones manuales de inventario"
          />
        </div>
      ) : null}

      <p className="text-sm text-muted">
        {isAdmin
          ? 'Totales de todo el inventario. No cambian con los filtros de la tabla.'
          : 'Solo se cuentan tus movimientos. Los filtros de la tabla no alteran estos totales.'}
      </p>
    </section>
  )
}

type SummaryCardProps = {
  label: string
  value: number
  icon: string
  tone: string
  hint: string
}

function SummaryCard({ label, value, icon, tone, hint }: SummaryCardProps) {
  return (
    <article className="rounded-[8px] border border-line bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
          {label}
        </span>
        <Icon name={icon} className="text-lg text-palm" />
      </div>
      <p
        className={cn(
          'mt-3 font-mono text-2xl font-bold tracking-tight',
          tone,
        )}
      >
        {formatCount(value)}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </article>
  )
}
