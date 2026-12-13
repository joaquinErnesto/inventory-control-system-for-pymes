import { useId } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import { paths } from '../../../shared/constants/navigation'

const REPORTS = [
  {
    to: paths.reportsLowStock,
    title: 'Stock bajo',
    description: 'Productos activos en o por debajo de su stock mínimo.',
    icon: 'inventory_2',
  },
  {
    to: paths.reportsExpiring,
    title: 'Próximos a vencer',
    description: 'Lotes con stock que vencen dentro del plazo elegido.',
    icon: 'event_busy',
  },
  {
    to: paths.reportsPerformance,
    title: 'Desempeño de ventas',
    description: 'KPIs, serie diaria y ventas de un período.',
    icon: 'monitoring',
  },
] as const

/**
 * `FR-REP-01`: the hub only navigates. There is no export endpoint, so
 * "Exportar CSV" is rendered disabled with the reason instead of as a dead
 * button or an invented download.
 */
export function ReportsHubPage() {
  const exportHelpId = useId()

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Reportes</h1>
        <p className="mt-1 text-sm text-muted">
          Reportes de inventario y ventas. Solo los administradores pueden
          consultarlos.
        </p>
      </header>

      <ul aria-label="Reportes disponibles" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTS.map((report) => (
          <li key={report.to}>
            <Link
              to={report.to}
              className="flex h-full flex-col gap-2 rounded-[8px] border border-line bg-surface p-5 transition-colors hover:border-palm/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
            >
              <Icon name={report.icon} className="text-xl text-palm" />
              <span className="text-base font-semibold text-ink">
                {report.title}
              </span>
              <span className="text-sm text-muted">{report.description}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-line bg-surface p-5">
        <div>
          <p className="text-sm font-semibold text-ink">Exportar</p>
          <p id={exportHelpId} className="mt-1 text-sm text-muted">
            La API no expone exportación a CSV ni a ningún otro formato, así
            que la acción queda deshabilitada.
          </p>
        </div>

        <Button disabled aria-describedby={exportHelpId}>
          Exportar CSV
        </Button>
      </div>
    </section>
  )
}
