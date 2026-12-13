import { EmployeeSummaryCards } from '../components/EmployeeSummaryCards'
import { QuickCatalogPanel } from '../components/QuickCatalogPanel'
import { TodayActivityPanel } from '../components/TodayActivityPanel'

export function EmployeeDashboardPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Operación</h1>
        <p className="mt-1 text-sm text-muted">
          Tu actividad de hoy y el catálogo del día.
        </p>
      </div>

      <EmployeeSummaryCards />

      <TodayActivityPanel
        title="Mi actividad de hoy"
        emptyMessage="Todavía no registraste movimientos hoy."
      />

      <QuickCatalogPanel />
    </section>
  )
}
