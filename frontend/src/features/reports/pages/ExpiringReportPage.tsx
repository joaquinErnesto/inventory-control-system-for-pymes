import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { DataTable } from '../../../shared/components/data-table/DataTable'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { paths } from '../../../shared/constants/navigation'
import { EXPIRING_COLUMNS } from '../components/expiringColumns'
import {
  EXPIRING_DAYS_DEFAULT,
  EXPIRING_DAYS_MAX,
  EXPIRING_DAYS_MIN,
} from '../constants'
import { useExpiringSoon } from '../hooks/useExpiringSoon'
import { REPORT_SORT, noopSort, reportPagination } from '../table'
import { expiringDaysSchema } from '../validators/expiringDaysSchema'

/**
 * `FR-REP-03`: the window is a server parameter (1–365 days). B4 is open, so
 * the report offers no navigation to the batch and no loss action.
 */
export function ExpiringReportPage() {
  const [daysInput, setDaysInput] = useState(String(EXPIRING_DAYS_DEFAULT))
  const [days, setDays] = useState(EXPIRING_DAYS_DEFAULT)
  const [fieldError, setFieldError] = useState<string | null>(null)

  const report = useExpiringSoon(days)
  const rows = report.data ?? []

  function handleApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const result = expiringDaysSchema.safeParse(daysInput)

    if (!result.success) {
      setFieldError(result.error.issues[0]?.message ?? 'Días inválidos.')
      return
    }

    setFieldError(null)
    setDays(Number.parseInt(result.data, 10))
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <Link
          to={paths.reports}
          className="text-sm text-palm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
        >
          Volver a reportes
        </Link>

        <h1 className="text-2xl font-semibold text-ink">Próximos a vencer</h1>
        <p className="text-sm text-muted">
          Lotes con stock que vencen en los próximos {days} días.
        </p>
      </header>

      <form
        className="flex flex-wrap items-end gap-3"
        noValidate
        onSubmit={handleApply}
      >
        <div className="w-full max-w-[180px]">
          <TextField
            label="Días"
            type="number"
            inputMode="numeric"
            min={EXPIRING_DAYS_MIN}
            max={EXPIRING_DAYS_MAX}
            value={daysInput}
            error={fieldError ?? undefined}
            onChange={(event) => setDaysInput(event.target.value)}
          />
        </div>

        <Button type="submit" className="h-10 px-4">
          Aplicar
        </Button>
      </form>

      <p className="text-sm text-muted">
        Este reporte no incluye el identificador del lote, el proveedor ni los
        precios (B4), así que no ofrece enlace al lote ni acción para registrar
        la pérdida desde aquí.
      </p>

      <DataTable
        caption="Reporte de próximos a vencer"
        columns={EXPIRING_COLUMNS}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={report.isPending}
        isError={report.isError}
        error={report.error}
        onRetry={() => void report.refetch()}
        emptyTitle="No hay lotes próximos a vencer en ese plazo."
        emptyDescription="Prueba con un plazo mayor o vuelve más tarde."
        sort={REPORT_SORT}
        onSort={noopSort}
        pagination={reportPagination(rows.length)}
        onPageChange={noopSort}
      />
    </section>
  )
}
