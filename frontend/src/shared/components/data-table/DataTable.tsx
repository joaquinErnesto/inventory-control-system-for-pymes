import type { ReactNode } from 'react'
import { requestErrorMessage } from '../../api/errors'
import type { SortOrder } from '../../api/queryKeys'
import { cn } from '../../lib/cn'
import { Alert } from '../feedback/Alert'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'

export type DataTableColumn<Row> = {
  id: string
  header: string
  cell: (row: Row) => ReactNode
  sortable?: boolean
  align?: 'left' | 'right'
}

export type DataTableSort = {
  field: string
  order: SortOrder
}

export type DataTablePagination = {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

type DataTableProps<Row> = {
  caption: string
  columns: readonly DataTableColumn<Row>[]
  rows: readonly Row[]
  getRowId: (row: Row) => string | number
  isLoading: boolean
  isError: boolean
  error?: unknown
  onRetry: () => void
  emptyTitle: string
  emptyDescription?: string
  emptyAction?: ReactNode
  sort: DataTableSort
  onSort: (field: string) => void
  pagination: DataTablePagination
  onPageChange: (page: number) => void
  toolbar?: ReactNode
  skeletonRows?: number
  isRefreshing?: boolean
}

const MAX_PAGE_BUTTONS = 5

function visiblePages(current: number, total: number): number[] {
  if (total <= 0) {
    return []
  }

  if (total <= MAX_PAGE_BUTTONS) {
    return Array.from({ length: total }, (_, index) => index + 1)
  }

  const half = Math.floor(MAX_PAGE_BUTTONS / 2)
  const start = Math.min(
    Math.max(current - half, 1),
    total - MAX_PAGE_BUTTONS + 1,
  )

  return Array.from({ length: MAX_PAGE_BUTTONS }, (_, index) => start + index)
}

function ariaSortFor<Row>(
  column: DataTableColumn<Row>,
  sort: DataTableSort,
): 'ascending' | 'descending' | 'none' | undefined {
  if (!column.sortable) {
    return undefined
  }

  if (sort.field !== column.id) {
    return 'none'
  }

  return sort.order === 'asc' ? 'ascending' : 'descending'
}

export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowId,
  isLoading,
  isError,
  error,
  onRetry,
  emptyTitle,
  emptyDescription,
  emptyAction,
  sort,
  onSort,
  pagination,
  onPageChange,
  toolbar,
  skeletonRows = 6,
  isRefreshing = false,
}: DataTableProps<Row>) {
  const columnCount = columns.length
  const hasRows = rows.length > 0
  const firstItem =
    pagination.totalItems === 0
      ? 0
      : (pagination.page - 1) * pagination.pageSize + 1
  const lastItem = Math.min(
    pagination.page * pagination.pageSize,
    pagination.totalItems,
  )

  return (
    <section className="overflow-hidden rounded-[8px] border border-line bg-surface">
      {toolbar ? <div className="border-b border-line px-4 py-3">{toolbar}</div> : null}

      {isRefreshing ? (
        <span role="status" className="sr-only">
          Actualizando…
        </span>
      ) : null}

      <div className="overflow-x-auto">
        <table
          aria-busy={isLoading || isRefreshing}
          className="w-full min-w-[720px] border-collapse text-left"
        >
          <caption className="sr-only">{caption}</caption>

          <thead>
            <tr className="bg-paper">
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  aria-sort={ariaSortFor(column, sort)}
                  className={cn(
                    'px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted',
                    column.align === 'right' ? 'text-right' : 'text-left',
                  )}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      onClick={() => onSort(column.id)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-[4px] transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30',
                        column.align === 'right' && 'flex-row-reverse',
                      )}
                    >
                      <span>{column.header}</span>
                      <Icon
                        name={
                          sort.field === column.id
                            ? sort.order === 'asc'
                              ? 'arrow_upward'
                              : 'arrow_downward'
                            : 'swap_vert'
                        }
                        className="text-[14px]"
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="text-sm text-ink">
            {isLoading ? (
              Array.from({ length: skeletonRows }, (_, rowIndex) => (
                <tr key={`skeleton-${rowIndex}`} className="border-t border-line">
                  {columns.map((column) => (
                    <td key={column.id} className="px-4 py-3">
                      <div className="h-4 w-full animate-pulse rounded-[4px] bg-paper" />
                    </td>
                  ))}
                </tr>
              ))
            ) : null}

            {!isLoading && isError ? (
              <tr>
                <td colSpan={columnCount} className="px-4 py-4">
                  <Alert>{requestErrorMessage(error)}</Alert>
                  <Button
                    variant="ghost"
                    className="mt-2 h-8 px-0 text-sm text-palm"
                    onClick={onRetry}
                  >
                    Reintentar
                  </Button>
                </td>
              </tr>
            ) : null}

            {!isLoading && !isError && !hasRows ? (
              <tr>
                <td colSpan={columnCount} className="px-4 py-8 text-center">
                  <p className="text-sm font-medium text-ink">{emptyTitle}</p>
                  {emptyDescription ? (
                    <p className="mt-1 text-sm text-muted">{emptyDescription}</p>
                  ) : null}
                  {emptyAction ? <div className="mt-3">{emptyAction}</div> : null}
                </td>
              </tr>
            ) : null}

            {!isLoading && !isError && hasRows
              ? rows.map((row) => (
                  <tr
                    key={getRowId(row)}
                    className="border-t border-line transition-colors hover:bg-paper/60"
                  >
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={cn(
                          'px-4 py-3 align-middle',
                          column.align === 'right' ? 'text-right' : 'text-left',
                        )}
                      >
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))
              : null}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm text-muted">
          <span>
            Mostrando {firstItem}–{lastItem} de {pagination.totalItems}
          </span>

          <nav aria-label="Paginación" className="flex items-center gap-1">
            <Button
              variant="ghost"
              className="h-8 w-8 border border-line p-0"
              disabled={!pagination.hasPrevious}
              aria-label="Página anterior"
              onClick={() => onPageChange(pagination.page - 1)}
            >
              <Icon name="chevron_left" className="text-[18px]" />
            </Button>

            {visiblePages(pagination.page, pagination.totalPages).map(
              (pageNumber) => {
                const isCurrent = pageNumber === pagination.page

                return (
                  <Button
                    key={pageNumber}
                    variant={isCurrent ? 'primary' : 'ghost'}
                    className={cn(
                      'h-8 w-8 p-0 font-mono text-xs',
                      !isCurrent && 'border border-line',
                    )}
                    aria-label={`Página ${pageNumber}`}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={() => onPageChange(pageNumber)}
                  >
                    {pageNumber}
                  </Button>
                )
              },
            )}

            <Button
              variant="ghost"
              className="h-8 w-8 border border-line p-0"
              disabled={!pagination.hasNext}
              aria-label="Página siguiente"
              onClick={() => onPageChange(pagination.page + 1)}
            >
              <Icon name="chevron_right" className="text-[18px]" />
            </Button>
          </nav>
        </div>
      ) : null}
    </section>
  )
}
