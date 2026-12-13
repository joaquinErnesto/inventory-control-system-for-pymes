import { Link } from 'react-router'
import { DataTable } from '../../../shared/components/data-table/DataTable'
import { paths } from '../../../shared/constants/navigation'
import { LOW_STOCK_COLUMNS } from '../components/lowStockColumns'
import { useLowStock } from '../hooks/useLowStock'
import { REPORT_SORT, noopSort, reportPagination } from '../table'

/**
 * `FR-REP-02`: the report is the backend's list, unfiltered and unpaginated.
 * "Faltante" is computed in the mapper with `decimal.js`; category and last
 * entry render `—` because the endpoint does not return them (B7).
 */
export function LowStockReportPage() {
  const report = useLowStock()
  const rows = report.data ?? []

  const countLabel =
    rows.length === 1
      ? '1 producto en o por debajo del mínimo'
      : `${rows.length} productos en o por debajo del mínimo`

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <Link
          to={paths.reports}
          className="text-sm text-palm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
        >
          Volver a reportes
        </Link>

        <h1 className="text-2xl font-semibold text-ink">Stock bajo</h1>
        <p className="text-sm text-muted">
          {report.data
            ? countLabel
            : 'Productos activos en o por debajo de su stock mínimo.'}
        </p>
      </header>

      <DataTable
        caption="Reporte de stock bajo"
        columns={LOW_STOCK_COLUMNS}
        rows={rows}
        getRowId={(row) => row.productId}
        isLoading={report.isPending}
        isError={report.isError}
        error={report.error}
        onRetry={() => void report.refetch()}
        emptyTitle="No hay productos bajo el mínimo."
        emptyDescription="Cuando el stock de un producto llegue a su mínimo aparecerá aquí."
        sort={REPORT_SORT}
        onSort={noopSort}
        pagination={reportPagination(rows.length)}
        onPageChange={noopSort}
      />
    </section>
  )
}
