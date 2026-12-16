import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { SortOrder } from '../../../shared/api/queryKeys'
import { useAuth } from '../../../shared/auth/useAuth'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { LossFilters } from '../components/LossFilters'
import { LossSummaryCards } from '../components/LossSummaryCards'
import { LOSS_COLUMNS } from '../components/lossColumns'
import {
  DEFAULT_LOSS_SORT,
  LOSS_PAGE_SIZE,
  isLossSortField,
  type LossSortField,
} from '../constants'
import {
  EMPTY_LOSS_FILTERS,
  buildLossParams,
  hasActiveLossFilters,
} from '../filters'
import { useLossCatalogs } from '../hooks/useLossCatalogs'
import { useLosses } from '../hooks/useLosses'
import { mapLossSummary } from '../mappers'
import type { LossFilterValues } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: LOSS_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

/**
 * `FR-LOSS-01`: the list reads `GET /losses`, which already scopes an employee
 * to their own records. `FR-LOSS-05` adds the computed summary that replaces
 * the acta/folio/daily table, and `FR-LOSS-06` connects the B5 server filters
 * (product, reason, user and date range).
 */
export function LossesPage() {
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<LossSortField>(DEFAULT_LOSS_SORT)
  const [order, setOrder] = useState<SortOrder>('desc')
  const [filters, setFilters] = useState<LossFilterValues>(EMPTY_LOSS_FILTERS)

  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const catalogs = useLossCatalogs()

  const params = useMemo(
    () => buildLossParams(filters, page, sort, order),
    [filters, page, sort, order],
  )

  const losses = useLosses(params)

  const rows = useMemo(() => losses.data?.items ?? [], [losses.data])
  const pagination = losses.data?.pagination ?? EMPTY_PAGINATION
  const hasFilters = hasActiveLossFilters(filters)

  const summary = useMemo(
    () => mapLossSummary(rows, pagination.totalItems),
    [rows, pagination.totalItems],
  )

  const totalLabel =
    pagination.totalItems === 1
      ? '1 pérdida registrada'
      : `${pagination.totalItems} pérdidas registradas`

  function handleSort(field: string) {
    if (!isLossSortField(field)) {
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

  function handleFiltersChange(next: LossFilterValues) {
    setFilters(next)
    setPage(1)
  }

  function handleFiltersReset() {
    setFilters(EMPTY_LOSS_FILTERS)
    setPage(1)
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Pérdidas</h1>
          <p className="mt-1 text-sm text-muted">
            {losses.data
              ? totalLabel
              : 'Registro de pérdidas de inventario: producto, lote, cantidad y motivo.'}
          </p>
          {isAdmin ? null : (
            <p className="mt-1 text-sm text-muted">
              Solo se muestran las pérdidas que registraste.
            </p>
          )}
        </div>

        <Link
          to={paths.lossNew}
          className={cn(buttonVariants({ variant: 'primary' }), 'px-4')}
        >
          Registrar pérdida
        </Link>
      </div>

      {losses.isError ? null : (
        <LossSummaryCards summary={summary} isLoading={losses.isPending} />
      )}

      <DataTable
        caption="Pérdidas registradas"
        columns={LOSS_COLUMNS}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={losses.isPending}
        isRefreshing={losses.isFetching && !losses.isPending}
        isError={losses.isError}
        error={losses.error}
        onRetry={() => void losses.refetch()}
        emptyTitle={
          hasFilters
            ? 'No hay pérdidas con estos filtros.'
            : 'No hay pérdidas registradas.'
        }
        emptyDescription={
          hasFilters
            ? 'Ajusta el rango de fechas, el producto o el motivo, o limpia los filtros para ver todas las pérdidas permitidas.'
            : 'Cuando se registre una pérdida aparecerá aquí con su lote y su motivo.'
        }
        emptyAction={
          hasFilters ? (
            <Button
              variant="ghost"
              className="h-8 border border-line px-3"
              onClick={handleFiltersReset}
            >
              Limpiar filtros
            </Button>
          ) : (
            <Link
              to={paths.lossNew}
              className={cn(
                buttonVariants({ variant: 'ghost' }),
                'h-8 border border-line px-3',
              )}
            >
              Registrar la primera pérdida
            </Link>
          )
        }
        toolbar={
          <LossFilters
            filters={filters}
            onChange={handleFiltersChange}
            onReset={handleFiltersReset}
            productOptions={catalogs.productOptions}
            userOptions={catalogs.userOptions}
            canFilterByUser={isAdmin}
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
