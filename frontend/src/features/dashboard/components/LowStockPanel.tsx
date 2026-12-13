import { formatCount } from '../../../shared/lib/counts'
import { useLowStockReport } from '../hooks/useDashboard'
import { DashboardCard } from './DashboardCard'

export function LowStockPanel() {
  const report = useLowStockReport()
  const rows = report.data ?? []

  return (
    <DashboardCard
      title="Atención requerida: stock bajo"
      icon="warning"
      isLoading={report.isPending}
      isError={report.isError}
      error={report.error}
      onRetry={() => void report.refetch()}
      isEmpty={rows.length === 0}
      emptyMessage="No hay productos con stock bajo."
    >
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li
            key={row.productId}
            className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{row.productName}</p>
              <p className="mt-0.5 font-mono text-xs text-muted">
                Actual {formatCount(row.currentStock)} / mínimo{' '}
                {formatCount(row.minThreshold)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <span className="inline-flex rounded-[4px] border border-warning/30 bg-warning/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-warning">
                {row.statusLabel}
              </span>
              <p className="mt-1 font-mono text-xs text-muted">Faltante: {row.shortage}</p>
            </div>
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
