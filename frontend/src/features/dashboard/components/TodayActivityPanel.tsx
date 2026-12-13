import { formatSignedCount } from '../../../shared/lib/counts'
import { useTodayActivity } from '../hooks/useDashboard'
import { DashboardCard } from './DashboardCard'

type TodayActivityPanelProps = {
  title?: string
  emptyMessage?: string
}

export function TodayActivityPanel({
  title = 'Actividad de hoy',
  emptyMessage = 'Todavía no hay movimientos hoy.',
}: TodayActivityPanelProps = {}) {
  const activity = useTodayActivity()
  const rows = activity.data?.items ?? []

  return (
    <DashboardCard
      title={title}
      icon="swap_horiz"
      isLoading={activity.isPending}
      isError={activity.isError}
      error={activity.error}
      onRetry={() => void activity.refetch()}
      isEmpty={rows.length === 0}
      emptyMessage={emptyMessage}
    >
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">{row.typeLabel}</p>
              <p className="mt-0.5 truncate text-xs text-muted">{row.productLabel}</p>
            </div>
            <div className="shrink-0 text-right">
              <p
                className={
                  typeof row.quantityChanged !== 'number'
                    ? 'font-mono text-sm text-muted'
                    : row.quantityChanged < 0
                      ? 'font-mono text-sm text-danger'
                      : 'font-mono text-sm text-success'
                }
              >
                {formatSignedCount(row.quantityChanged)}
              </p>
              <p className="mt-0.5 text-xs text-muted">{row.performedAt}</p>
            </div>
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
