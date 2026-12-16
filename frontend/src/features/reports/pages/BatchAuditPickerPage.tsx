import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { DataTable } from '../../../shared/components/data-table/DataTable'
import { paths } from '../../../shared/constants/navigation'
import { BATCH_PICKER_COLUMNS } from '../components/batchPickerColumns'
import {
  AUDIT_PICKER_PAGE_SIZE,
  AUDIT_PICKER_SORT,
} from '../constants'
import { useBatchPicker } from '../hooks/useBatchPicker'
import { REPORT_SORT, noopSort } from '../table'

/**
 * `FR-REP-07`: SA-10 asks for four reports. `GET /reports/batch-audit/{id}`
 * requires a batch, so this screen is the selector: a server-paginated
 * `GET /batches` list where the admin picks the batch to audit.
 */
export function BatchAuditPickerPage() {
  const [page, setPage] = useState(1)

  const params = useMemo(
    () => ({
      skip: (page - 1) * AUDIT_PICKER_PAGE_SIZE,
      limit: AUDIT_PICKER_PAGE_SIZE,
      sort: AUDIT_PICKER_SORT.field,
      order: AUDIT_PICKER_SORT.order,
    }),
    [page],
  )

  const batches = useBatchPicker(params)
  const rows = batches.data?.items ?? []
  const pagination = batches.data?.pagination ?? {
    page: 1,
    pageSize: AUDIT_PICKER_PAGE_SIZE,
    totalItems: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  }

  const totalLabel =
    pagination.totalItems === 1
      ? '1 lote disponible para auditar'
      : `${pagination.totalItems} lotes disponibles para auditar`

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <Link
          to={paths.reports}
          className="text-sm text-palm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
        >
          Volver a reportes
        </Link>

        <h1 className="text-2xl font-semibold text-ink">Auditoría de lote</h1>
        <p className="text-sm text-muted">
          {batches.data
            ? totalLabel
            : 'Elige un lote para revisar todos sus movimientos y su saldo.'}
        </p>
      </header>

      <DataTable
        caption="Lotes para auditar"
        columns={BATCH_PICKER_COLUMNS}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={batches.isPending}
        isRefreshing={batches.isFetching && !batches.isPending}
        isError={batches.isError}
        error={batches.error}
        onRetry={() => void batches.refetch()}
        emptyTitle="No hay lotes registrados."
        emptyDescription="Cuando se reciba inventario, los lotes aparecerán en esta lista."
        sort={REPORT_SORT}
        onSort={noopSort}
        pagination={pagination}
        onPageChange={setPage}
      />
    </section>
  )
}
