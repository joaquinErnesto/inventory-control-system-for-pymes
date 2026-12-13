import { useRecentSales } from '../hooks/useDashboard'
import { DashboardCard } from './DashboardCard'

export function RecentSalesPanel() {
  const sales = useRecentSales()
  const rows = sales.data?.items ?? []

  return (
    <DashboardCard
      title="Ventas recientes"
      icon="receipt_long"
      isLoading={sales.isPending}
      isError={sales.isError}
      error={sales.error}
      onRetry={() => void sales.refetch()}
      isEmpty={rows.length === 0}
      emptyMessage="Todavía no hay ventas registradas."
    >
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">Venta #{row.id}</p>
              <p className="mt-0.5 text-xs text-muted">
                {row.soldAt} · {row.customerLabel}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-mono text-sm text-ink">{row.total}</p>
              <p className="mt-0.5 text-xs text-muted">
                {row.paymentMethod} · {row.paymentStatus}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
