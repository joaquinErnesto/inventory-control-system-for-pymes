import { useMemo, useState } from 'react'
import type { SortOrder } from '../../../shared/api/queryKeys'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import { MovementFilters } from '../components/MovementFilters'
import { MovementSummaryCards } from '../components/MovementSummaryCards'
import { MOVEMENT_COLUMNS } from '../components/movementColumns'
import {
  DEFAULT_MOVEMENT_SORT,
  MOVEMENT_PAGE_SIZE,
  isMovementSortField,
  type MovementSortField,
} from '../constants'
import { EMPTY_MOVEMENT_FILTERS, buildMovementParams } from '../filters'
import { useMovementCatalogs } from '../hooks/useMovementCatalogs'
import { useTransactions } from '../hooks/useTransactions'
import type { MovementFilterValues } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: MOVEMENT_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

export function MovementsPage() {
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<MovementSortField>(DEFAULT_MOVEMENT_SORT)
  const [order, setOrder] = useState<SortOrder>('desc')
  const [filters, setFilters] = useState<MovementFilterValues>(
    EMPTY_MOVEMENT_FILTERS,
  )

  const catalogs = useMovementCatalogs()
  const params = useMemo(
    () => buildMovementParams(filters, page, sort, order),
    [filters, page, sort, order],
  )

  const transactions = useTransactions(
    params,
    catalogs.productNames,
    catalogs.batchNumbers,
    catalogs.userNames,
  )

  const rows = transactions.data?.items ?? []
  const pagination = transactions.data?.pagination ?? EMPTY_PAGINATION

  const totalLabel =
    pagination.totalItems === 1
      ? '1 movimiento registrado'
      : `${pagination.totalItems} movimientos registrados`

  function handleSort(field: string) {
    if (!isMovementSortField(field)) {
      return
    }

    if (field === sort) {
      setOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSort(field)
      setOrder('asc')
    }

    setPage(1)
  }

  function handleFilters(next: MovementFilterValues) {
    setFilters(next)
    setPage(1)
  }

  function resetFilters() {
    setFilters(EMPTY_MOVEMENT_FILTERS)
    setPage(1)
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Movimientos</h1>
        <p className="mt-1 text-sm text-muted">
          {transactions.data
            ? totalLabel
            : 'Libro de inventario: entradas, salidas, pérdidas y ajustes.'}
        </p>
      </div>

      <MovementSummaryCards />

      <DataTable
        caption="Movimientos de inventario"
        columns={MOVEMENT_COLUMNS}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={transactions.isPending}
        isRefreshing={transactions.isFetching && !transactions.isPending}
        isError={transactions.isError}
        error={transactions.error}
        onRetry={() => void transactions.refetch()}
        emptyTitle="No hay movimientos registrados."
        emptyDescription="Cuando se registren entradas, salidas, pérdidas o ajustes aparecerán aquí."
        emptyAction={
          <Button
            variant="ghost"
            className="h-8 border border-line px-3"
            onClick={() => void transactions.refetch()}
          >
            Actualizar
          </Button>
        }
        toolbar={
          <MovementFilters
            filters={filters}
            onChange={handleFilters}
            onReset={resetFilters}
            productOptions={catalogs.productOptions}
            batchOptions={catalogs.batchOptions}
            userOptions={catalogs.userOptions}
            canFilterByUser={catalogs.canFilterByUser}
            productFilterUnavailable={catalogs.productFilterUnavailable}
            batchFilterUnavailable={catalogs.batchFilterUnavailable}
            userFilterUnavailable={catalogs.userFilterUnavailable}
          />
        }
        sort={{ field: sort, order }}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={setPage}
      />
    </section>
  )
}
