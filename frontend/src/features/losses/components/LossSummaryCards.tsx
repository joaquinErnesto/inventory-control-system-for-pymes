import { formatCount } from '../../../shared/lib/counts'
import type { LossSummary } from '../types'

type LossSummaryCardsProps = {
  summary: LossSummary
  isLoading: boolean
}

function SummarySkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-[108px] animate-pulse rounded-[8px] border border-line bg-surface"
    />
  )
}

type SummaryCardProps = {
  label: string
  value: number
  hint: string
}

function SummaryCard({ label, value, hint }: SummaryCardProps) {
  return (
    <article className="rounded-[8px] border border-line bg-surface p-5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        {label}
      </span>
      <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-ink">
        {formatCount(value)}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </article>
  )
}

/**
 * `FR-LOSS-05`: replaces the "acta", the folio and the daily movements table,
 * which have no endpoint, with a summary computed from the loaded page plus
 * the real total the API returns. The copy states the scope so no figure is
 * presented as a daily total.
 */
export function LossSummaryCards({ summary, isLoading }: LossSummaryCardsProps) {
  const totalLabel =
    summary.totalRecords === 1
      ? '1 registro en total'
      : `${formatCount(summary.totalRecords)} registros en total`

  return (
    <section aria-label="Resumen de pérdidas" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-ink">
          Resumen de la página
        </h2>
        {isLoading ? null : (
          <p className="text-sm text-muted">{totalLabel}</p>
        )}
      </div>

      {isLoading ? (
        <div aria-busy="true" className="grid gap-4 sm:grid-cols-3">
          <SummarySkeleton />
          <SummarySkeleton />
          <SummarySkeleton />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <SummaryCard
              label="Registros en esta página"
              value={summary.pageRecords}
              hint="Filas cargadas ahora mismo"
            />
            <SummaryCard
              label="Unidades perdidas"
              value={summary.pageUnits}
              hint="Suma de las filas de esta página"
            />
            <SummaryCard
              label="Registros totales"
              value={summary.totalRecords}
              hint="Total informado por el servidor"
            />
          </div>

          <ul
            aria-label="Pérdidas por motivo en esta página"
            className="flex flex-wrap gap-2"
          >
            {summary.reasonCounts.map((entry) => (
              <li
                key={entry.reason}
                className="rounded-[6px] border border-line bg-surface px-3 py-1.5 text-sm"
              >
                <span className="text-muted">{entry.label}: </span>
                <span className="font-mono font-semibold text-ink">
                  {entry.count}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="text-sm text-muted">
        Calculado sobre los registros cargados en esta página. La API no expone
        un acta, un folio ni un resumen diario de pérdidas.
      </p>
    </section>
  )
}
