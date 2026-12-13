import { useState } from 'react'
import {
  DataTable,
  type DataTableColumn,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { formatSignedCount } from '../../../shared/lib/counts'
import { cn } from '../../../shared/lib/cn'
import {
  PRODUCT_MOVEMENTS_PAGE_SIZE,
  useProductMovements,
} from '../hooks/useProductMovements'
import type { ProductMovementRow } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: PRODUCT_MOVEMENTS_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

const MOVEMENT_SORT = { field: 'performed_at', order: 'desc' } as const

const MOVEMENT_COLUMNS: DataTableColumn<ProductMovementRow>[] = [
  {
    id: 'performed_at',
    header: 'Fecha',
    cell: (row) => <span className="whitespace-nowrap">{row.performedAt}</span>,
  },
  {
    id: 'type',
    header: 'Tipo',
    cell: (row) => row.typeLabel,
  },
  {
    id: 'quantity',
    header: 'Cantidad',
    align: 'right',
    cell: (row) => (
      <span
        className={cn(
          'font-mono',
          row.quantity > 0 && 'text-success',
          row.quantity < 0 && 'text-danger',
          row.quantity === 0 && 'text-muted',
        )}
      >
        {formatSignedCount(row.quantity)}
      </span>
    ),
  },
  {
    id: 'batch',
    header: 'Lote',
    cell: (row) => <span className="font-mono text-muted">{row.batchLabel}</span>,
  },
  {
    id: 'user',
    header: 'Usuario',
    cell: (row) => <span className="text-muted">{row.userLabel}</span>,
  },
  {
    id: 'notes',
    header: 'Notas',
    cell: (row) =>
      row.notes?.trim() ? (
        <span className="block max-w-[220px] truncate" title={row.notes}>
          {row.notes}
        </span>
      ) : (
        <span className="text-muted">—</span>
      ),
  },
]

type ProductMovementsPanelProps = {
  productId: number
}

export function ProductMovementsPanel({ productId }: ProductMovementsPanelProps) {
  const [page, setPage] = useState(1)
  const movements = useProductMovements(productId, page)
  const rows = movements.data?.items ?? []
  const pagination = movements.data?.pagination ?? EMPTY_PAGINATION

  return (
    <section
      aria-labelledby="product-movements-title"
      className="space-y-3"
    >
      <div>
        <h2
          id="product-movements-title"
          className="text-base font-semibold text-ink"
        >
          Movimientos
        </h2>
        <p className="mt-1 text-sm text-muted">
          Entradas, salidas y ajustes registrados para este producto.
        </p>
      </div>

      <DataTable
        caption="Movimientos del producto"
        columns={MOVEMENT_COLUMNS}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={movements.isPending}
        isRefreshing={movements.isFetching && !movements.isPending}
        isError={movements.isError}
        error={movements.error}
        onRetry={() => void movements.refetch()}
        emptyTitle="Sin movimientos registrados."
        emptyDescription="Los movimientos de este producto aparecerán aquí."
        sort={MOVEMENT_SORT}
        onSort={() => undefined}
        pagination={pagination}
        onPageChange={setPage}
        skeletonRows={4}
      />
    </section>
  )
}
