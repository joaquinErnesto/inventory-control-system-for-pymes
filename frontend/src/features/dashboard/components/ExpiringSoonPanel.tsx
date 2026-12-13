import {
  formatDaysRemaining,
  formatUnits,
} from '../../../shared/lib/counts'
import { useExpiringSoonReport } from '../hooks/useDashboard'
import { DashboardCard } from './DashboardCard'

export function ExpiringSoonPanel() {
  const report = useExpiringSoonReport()
  const rows = report.data ?? []

  return (
    <DashboardCard
      title="Próximos a vencer"
      icon="event_busy"
      isLoading={report.isPending}
      isError={report.isError}
      error={report.error}
      onRetry={() => void report.refetch()}
      isEmpty={rows.length === 0}
      emptyMessage="No hay lotes por vencer en los próximos 30 días."
    >
      <ul className="divide-y divide-line">
        {rows.map((row, index) => (
          <li
            key={`${row.productName}-${row.batchNumber ?? index}`}
            className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{row.productName}</p>
              <p className="mt-0.5 text-xs text-muted">
                Lote {row.batchNumber ?? '—'} · {formatUnits(row.quantity)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-sm text-ink">{row.expirationDate}</p>
              <p className="mt-0.5 text-xs text-danger">
                {formatDaysRemaining(row.daysRemaining)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
