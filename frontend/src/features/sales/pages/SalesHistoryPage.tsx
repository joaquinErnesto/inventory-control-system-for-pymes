import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { SortOrder } from '../../../shared/api/queryKeys'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { SALE_COLUMNS } from '../components/saleColumns'
import { SaleFilters } from '../components/SaleFilters'
import {
  DEFAULT_SALES_SORT,
  SALES_PAGE_SIZE,
  isSalesSortField,
  type SalesSortField,
} from '../constants'
import {
  EMPTY_SALE_FILTERS,
  buildSaleParams,
  hasActiveSaleFilters,
} from '../filters'
import { useSaleCatalogs } from '../hooks/useSaleCatalogs'
import { useSales } from '../hooks/useSales'
import type { SaleFilterValues } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: SALES_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

/**
 * `FR-SALES-08`: sales history. It uses `GET /sales` with server pagination,
 * sorting, the B5 filters (customer, payment method, payment status and date
 * range) and the joined customer/cashier names (B3).
 */
export function SalesHistoryPage() {
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<SalesSortField>(DEFAULT_SALES_SORT)
  const [order, setOrder] = useState<SortOrder>('desc')
  const [filters, setFilters] = useState<SaleFilterValues>(EMPTY_SALE_FILTERS)

  const catalogs = useSaleCatalogs()

  const params = useMemo(
    () => buildSaleParams(filters, page, sort, order),
    [filters, page, sort, order],
  )

  const sales = useSales(params)

  const rows = sales.data?.items ?? []
  const pagination = sales.data?.pagination ?? EMPTY_PAGINATION
  const hasFilters = hasActiveSaleFilters(filters)

  const totalLabel =
    pagination.totalItems === 1
      ? '1 venta registrada'
      : `${pagination.totalItems} ventas registradas`

  function handleSort(field: string) {
    if (!isSalesSortField(field)) {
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

  function handleFiltersChange(next: SaleFilterValues) {
    setFilters(next)
    setPage(1)
  }

  function handleFiltersReset() {
    setFilters(EMPTY_SALE_FILTERS)
    setPage(1)
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Ventas</h1>
          <p className="mt-1 text-sm text-muted">
            {sales.data
              ? totalLabel
              : 'Historial de ventas registradas: recibos, cliente y total.'}
          </p>
        </div>

        <Link
          to={paths.pos}
          className={cn(buttonVariants({ variant: 'primary' }), 'px-4')}
        >
          Nueva venta
        </Link>
      </div>

      <DataTable
        caption="Historial de ventas"
        columns={SALE_COLUMNS}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={sales.isPending}
        isRefreshing={sales.isFetching && !sales.isPending}
        isError={sales.isError}
        error={sales.error}
        onRetry={() => void sales.refetch()}
        emptyTitle={
          hasFilters
            ? 'No hay ventas con estos filtros.'
            : 'No hay ventas registradas.'
        }
        emptyDescription={
          hasFilters
            ? 'Ajusta el rango de fechas, el cliente o el pago, o limpia los filtros para ver todas las ventas.'
            : 'Cuando se registre una venta aparecerá aquí con su recibo.'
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
              to={paths.pos}
              className={cn(
                buttonVariants({ variant: 'ghost' }),
                'h-8 border border-line px-3',
              )}
            >
              Ir al punto de venta
            </Link>
          )
        }
        toolbar={
          <SaleFilters
            filters={filters}
            onChange={handleFiltersChange}
            onReset={handleFiltersReset}
            customerOptions={catalogs.customerOptions}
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
