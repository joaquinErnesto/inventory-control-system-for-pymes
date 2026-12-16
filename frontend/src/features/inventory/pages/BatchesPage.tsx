import { useMemo, useState } from 'react'
import type { SortOrder } from '../../../shared/api/queryKeys'
import { can } from '../../../shared/auth/permissions'
import { useAuth } from '../../../shared/auth/useAuth'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { ConfirmDialog } from '../../../shared/components/dialog/ConfirmDialog'
import { Button } from '../../../shared/components/ui/Button'
import {
  BATCH_PAGE_SIZE,
  DEFAULT_BATCH_SORT,
  isBatchSortField,
  type BatchSortField,
} from '../constants'
import { BatchFilters } from '../components/BatchFilters'
import { buildBatchColumns } from '../components/batchColumns'
import { inventoryRequestErrorMessage } from '../errors'
import {
  EMPTY_BATCH_FILTERS,
  buildBatchListParams,
  hasActiveBatchFilters,
} from '../filters'
import { useBatches, useSupplierOptions } from '../hooks/useBatches'
import { useDeleteBatch } from '../hooks/useDeleteBatch'
import type { BatchFilterValues, InventoryBatchRow } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: BATCH_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

export function BatchesPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<BatchSortField>(DEFAULT_BATCH_SORT)
  const [order, setOrder] = useState<SortOrder>('desc')
  const [filters, setFilters] = useState<BatchFilterValues>(
    EMPTY_BATCH_FILTERS,
  )
  const [deleteTarget, setDeleteTarget] = useState<InventoryBatchRow | null>(
    null,
  )

  const params = useMemo(
    () => buildBatchListParams(filters, page, sort, order),
    [filters, page, sort, order],
  )

  const batches = useBatches(params)
  const supplierOptions = useSupplierOptions()
  const deleteBatch = useDeleteBatch()
  const rows = batches.data?.items ?? []
  const pagination = batches.data?.pagination ?? EMPTY_PAGINATION
  const canDelete = user ? can(user.role, 'inventory:delete') : false

  const totalLabel =
    pagination.totalItems === 1
      ? '1 lote registrado'
      : `${pagination.totalItems} lotes registrados`

  function handleSort(field: string) {
    if (!isBatchSortField(field)) {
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

  function handleFilters(next: BatchFilterValues) {
    setFilters(next)
    setPage(1)
  }

  function resetFilters() {
    setFilters(EMPTY_BATCH_FILTERS)
    setPage(1)
  }

  function openDelete(row: InventoryBatchRow) {
    deleteBatch.reset()
    setDeleteTarget(row)
  }

  function closeDelete() {
    setDeleteTarget(null)
    deleteBatch.reset()
  }

  function confirmDelete() {
    if (!deleteTarget) {
      return
    }

    deleteBatch.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null)

        if (rows.length === 1 && page > 1) {
          setPage(page - 1)
        }
      },
    })
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Lotes</h1>
          <p className="mt-1 text-sm text-muted">
            {batches.data
              ? totalLabel
              : 'Existencias y vencimientos por lote.'}
          </p>
        </div>
      </div>

      <DataTable
        caption="Lotes de inventario"
        columns={buildBatchColumns({ canDelete, onDelete: openDelete })}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={batches.isPending}
        isRefreshing={batches.isFetching && !batches.isPending}
        isError={batches.isError}
        error={batches.error}
        onRetry={() => void batches.refetch()}
        emptyTitle={
          hasActiveBatchFilters(filters)
            ? 'No hay lotes con esos filtros.'
            : 'No hay lotes registrados.'
        }
        emptyDescription={
          hasActiveBatchFilters(filters)
            ? 'Prueba con otro proveedor, otra fecha o sin el filtro de stock.'
            : 'Cuando se reciba inventario, los lotes aparecerán en esta lista.'
        }
        emptyAction={
          <Button
            variant="ghost"
            className="h-8 border border-line px-3"
            onClick={() => void batches.refetch()}
          >
            Actualizar
          </Button>
        }
        toolbar={
          <BatchFilters
            filters={filters}
            supplierOptions={supplierOptions}
            onChange={handleFilters}
            onReset={resetFilters}
          />
        }
        sort={{ field: sort, order }}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={setPage}
      />

      {deleteTarget ? (
        <ConfirmDialog
          title="Eliminar lote"
          description={
            <>
              ¿Seguro que quieres eliminar el lote{' '}
              <strong className="text-ink">
                {deleteTarget.batchNumber ?? `#${deleteTarget.id}`}
              </strong>
              ? Esta acción no se puede deshacer. Solo se elimina si no tiene
              ventas, pérdidas ni movimientos registrados.
            </>
          }
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          isPending={deleteBatch.isPending}
          error={
            deleteBatch.isError
              ? inventoryRequestErrorMessage(deleteBatch.error)
              : null
          }
          onConfirm={confirmDelete}
          onCancel={closeDelete}
        />
      ) : null}
    </section>
  )
}
