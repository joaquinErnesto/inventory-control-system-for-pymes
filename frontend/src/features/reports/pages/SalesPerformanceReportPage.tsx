import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { requestErrorMessage } from '../../../shared/api/errors'
import type { SalesPerformanceParams } from '../../../shared/api/queryKeys'
import { DataTable } from '../../../shared/components/data-table/DataTable'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { paths } from '../../../shared/constants/navigation'
import { formatCount } from '../../../shared/lib/counts'
import { formatMoney } from '../../../shared/lib/money'
import { DailySalesChart } from '../components/DailySalesChart'
import { PERFORMANCE_COLUMNS } from '../components/performanceColumns'
import { useSalesPerformance } from '../hooks/useSalesPerformance'
import { defaultPerformanceRange, performanceParams } from '../range'
import { REPORT_SORT, noopSort, reportPagination } from '../table'
import type { PerformanceRangeValues } from '../types'
import { performanceRangeSchema } from '../validators/performanceRangeSchema'

type KpiProps = {
  label: string
  value: string
  hint: string
}

function Kpi({ label, value, hint }: KpiProps) {
  return (
    <article className="rounded-[8px] border border-line bg-surface p-5">
      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        {label}
      </span>
      <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-ink">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </article>
  )
}

/**
 * `FR-REP-04`: both dates are required; the KPIs and the records come from the
 * backend, and the daily series is the only client-side grouping. `FR-REP-06`:
 * the chart has empty, loading and error states, and the daily table next to it
 * carries the same numbers as the accessible alternative.
 */
export function SalesPerformanceReportPage() {
  const initial = useMemo(() => defaultPerformanceRange(), [])
  const [params, setParams] = useState<SalesPerformanceParams>(initial.params)

  const report = useSalesPerformance(params)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PerformanceRangeValues>({
    resolver: zodResolver(performanceRangeSchema),
    defaultValues: {
      start_date: initial.startInput,
      end_date: initial.endInput,
    },
  })

  const submit = handleSubmit((values) => {
    const next = performanceParams(values.start_date, values.end_date)

    if (next) {
      setParams(next)
    }
  })

  const model = report.data
  const records = model?.records ?? []

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <Link
          to={paths.reports}
          className="text-sm text-palm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
        >
          Volver a reportes
        </Link>

        <h1 className="text-2xl font-semibold text-ink">Desempeño de ventas</h1>
        <p className="text-sm text-muted">
          Indicadores y ventas del período seleccionado. La API exige la fecha
          inicial y la final.
        </p>
      </header>

      <form
        className="flex flex-wrap items-end gap-3"
        noValidate
        onSubmit={submit}
      >
        <div className="w-full max-w-[200px]">
          <TextField
            label="Desde"
            type="date"
            error={errors.start_date?.message}
            {...register('start_date')}
          />
        </div>

        <div className="w-full max-w-[200px]">
          <TextField
            label="Hasta"
            type="date"
            error={errors.end_date?.message}
            {...register('end_date')}
          />
        </div>

        <Button type="submit" className="h-10 px-4" disabled={report.isFetching}>
          Consultar
        </Button>
      </form>

      {report.isError ? (
        <div className="space-y-2">
          <Alert>{requestErrorMessage(report.error)}</Alert>
          <Button
            variant="ghost"
            className="h-8 px-0 text-sm text-palm"
            onClick={() => void report.refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : null}

      {report.isPending ? (
        <p role="status" className="text-sm text-muted">
          Cargando reporte…
        </p>
      ) : null}

      {model ? (
        <>
          <section
            aria-label="Indicadores del período"
            className="grid gap-4 sm:grid-cols-3"
          >
            <Kpi
              label="Ventas"
              value={formatCount(model.totalSales)}
              hint="Ventas registradas en el período"
            />
            <Kpi
              label="Ingresos"
              value={formatMoney(model.totalRevenue)}
              hint="Suma de los totales de las ventas"
            />
            <Kpi
              label="Ticket promedio"
              value={formatMoney(model.averageSale)}
              hint="Ingreso total entre número de ventas"
            />
          </section>

          <section aria-label="Serie diaria de ventas" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-ink">
                Serie diaria
              </h2>
              <p className="text-sm text-muted">
                Calculada en el cliente a partir de las ventas del período.
              </p>
            </div>

            {model.daily.length === 0 ? (
              <p className="text-sm text-muted">
                No hay ventas en el período seleccionado.
              </p>
            ) : (
              <>
                <figure className="rounded-[8px] border border-line bg-surface p-4">
                  <figcaption className="sr-only">
                    Gráfico de ventas por día
                  </figcaption>
                  <DailySalesChart points={model.daily} />
                </figure>

                <div className="overflow-x-auto rounded-[8px] border border-line bg-surface">
                  <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                    <caption className="sr-only">
                      Serie diaria de ventas
                    </caption>
                    <thead>
                      <tr className="bg-paper">
                        <th scope="col" className="px-4 py-2 font-medium">
                          Día
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2 text-right font-medium"
                        >
                          Ventas
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2 text-right font-medium"
                        >
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {model.daily.map((point) => (
                        <tr key={point.date} className="border-t border-line">
                          <td className="px-4 py-2">{point.label}</td>
                          <td className="px-4 py-2 text-right">
                            {formatCount(point.count)}
                          </td>
                          <td className="px-4 py-2 text-right">
                            {formatMoney(point.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          <DataTable
            caption="Ventas del período"
            columns={PERFORMANCE_COLUMNS}
            rows={records}
            getRowId={(row) => row.id}
            isLoading={false}
            isError={false}
            onRetry={() => void report.refetch()}
            emptyTitle="No hay ventas en el período."
            emptyDescription="Cambia el rango de fechas para consultar otro período."
            sort={REPORT_SORT}
            onSort={noopSort}
            pagination={reportPagination(records.length)}
            onPageChange={noopSort}
          />
        </>
      ) : null}
    </section>
  )
}
