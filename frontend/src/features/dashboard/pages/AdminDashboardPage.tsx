import { ExpiringSoonPanel } from '../components/ExpiringSoonPanel'
import { LowStockPanel } from '../components/LowStockPanel'
import { RecentSalesPanel } from '../components/RecentSalesPanel'
import { SalesKpiCards } from '../components/SalesKpiCards'
import { TodayActivityPanel } from '../components/TodayActivityPanel'

export function AdminDashboardPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Panel</h1>
        <p className="mt-1 text-sm text-muted">Resumen operativo del día.</p>
      </div>

      <SalesKpiCards />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          <LowStockPanel />
          <ExpiringSoonPanel />
        </div>
        <div className="xl:col-span-4">
          <TodayActivityPanel />
        </div>
      </div>

      <RecentSalesPanel />
    </section>
  )
}
