import { useQuickCatalog } from '../hooks/useDashboard'
import { DashboardCard } from './DashboardCard'

export function QuickCatalogPanel() {
  const catalog = useQuickCatalog()
  const rows = catalog.data?.items ?? []

  return (
    <DashboardCard
      title="Catálogo rápido"
      icon="storefront"
      isLoading={catalog.isPending}
      isError={catalog.isError}
      error={catalog.error}
      onRetry={() => void catalog.refetch()}
      isEmpty={rows.length === 0}
      emptyMessage="No hay productos en el catálogo."
    >
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {rows.map((row) => (
          <li
            key={row.id}
            className="rounded-[6px] border border-line bg-paper p-3"
          >
            <p className="truncate text-sm font-medium text-ink">{row.name}</p>
            <p className="mt-0.5 text-xs text-muted">{row.unitLabel}</p>
            <p className="mt-2 font-mono text-sm text-ink">{row.price}</p>
          </li>
        ))}
      </ul>
    </DashboardCard>
  )
}
