import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { formatCount } from '../../../shared/lib/counts'
import { useTransactionSummary } from '../hooks/useDashboard'
import { KpiCard } from './KpiCard'

function SummarySkeleton() {
  return (
    <div
      className="h-[116px] animate-pulse rounded-[8px] border border-line bg-surface"
      aria-hidden="true"
    />
  )
}

export function EmployeeSummaryCards() {
  const summary = useTransactionSummary()

  if (summary.isPending) {
    return (
      <div className="grid gap-4 md:grid-cols-3" aria-busy="true">
        <SummarySkeleton />
        <SummarySkeleton />
        <SummarySkeleton />
      </div>
    )
  }

  if (summary.isError) {
    return (
      <div className="space-y-2">
        <Alert>{requestErrorMessage(summary.error)}</Alert>
        <Button
          variant="ghost"
          className="h-auto px-0 text-xs text-palm"
          onClick={() => void summary.refetch()}
        >
          Reintentar
        </Button>
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <KpiCard
        label="Movimientos"
        value={formatCount(summary.data.total)}
        icon="swap_horiz"
        hint={`${formatCount(summary.data.incoming)} entradas · ${formatCount(summary.data.outgoing)} salidas`}
      />
      <KpiCard
        label="Pérdidas"
        value={formatCount(summary.data.losses)}
        icon="warning"
        hint="Salidas registradas como pérdida"
      />
      <KpiCard
        label="Ajustes"
        value={formatCount(summary.data.adjustments)}
        icon="tune"
        hint="Correcciones manuales de inventario"
      />
    </div>
  )
}
