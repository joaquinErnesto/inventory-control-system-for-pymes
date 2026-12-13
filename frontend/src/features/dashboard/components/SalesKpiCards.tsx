import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { formatCount } from '../../../shared/lib/counts'
import { useSalesKpi } from '../hooks/useDashboard'
import { KpiCard } from './KpiCard'

function KpiSkeleton() {
  return (
    <div
      className="h-[116px] animate-pulse rounded-[8px] border border-line bg-surface"
      aria-hidden="true"
    />
  )
}

export function SalesKpiCards() {
  const kpi = useSalesKpi()

  if (kpi.isPending) {
    return (
      <div className="grid gap-4 md:grid-cols-3" aria-busy="true">
        <KpiSkeleton />
        <KpiSkeleton />
        <KpiSkeleton />
      </div>
    )
  }

  if (kpi.isError) {
    return (
      <div className="space-y-2">
        <Alert>{requestErrorMessage(kpi.error)}</Alert>
        <Button
          variant="ghost"
          className="h-auto px-0 text-xs text-palm"
          onClick={() => void kpi.refetch()}
        >
          Reintentar
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <KpiCard
        label="Ventas de hoy"
        value={kpi.data.revenue}
        icon="payments"
        hint="Ingresos registrados en el día"
      />
      <KpiCard
        label="Tickets de hoy"
        value={formatCount(kpi.data.salesCount)}
        icon="receipt_long"
        hint="Ventas procesadas en el día"
      />
      <KpiCard
        label="Ticket promedio"
        value={kpi.data.averageSale}
        icon="trending_up"
        hint="Promedio por venta de hoy"
      />
    </div>
  )
}
