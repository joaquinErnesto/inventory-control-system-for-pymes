import { type DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import { BATCH_SORT_FIELDS, type BatchSortField } from '../constants'
import type { InventoryBatchRow } from '../types'

function isSortable(field: string): field is BatchSortField {
  return (BATCH_SORT_FIELDS as readonly string[]).includes(field)
}

type BuildBatchColumnsOptions = {
  canDelete: boolean
  onDelete: (row: InventoryBatchRow) => void
}

export function buildBatchColumns({
  canDelete,
  onDelete,
}: BuildBatchColumnsOptions): DataTableColumn<InventoryBatchRow>[] {
  const baseColumns: DataTableColumn<InventoryBatchRow>[] = [
    {
      id: 'batch_number',
      header: 'Lote',
      cell: (row) => (
        <span className="font-mono font-medium text-ink">
          {row.batchNumber ?? '—'}
        </span>
      ),
    },
    {
      id: 'product',
      header: 'Producto',
      cell: (row) => (
        <span className={row.productName ? 'text-ink' : 'text-muted'}>
          {row.productName ?? '—'}
        </span>
      ),
    },
    {
      id: 'supplier',
      header: 'Proveedor',
      cell: (row) => (
        <span className={row.supplierName ? 'text-ink' : 'text-muted'}>
          {row.supplierName ?? '—'}
        </span>
      ),
    },
    {
      id: 'received_date',
      header: 'Recibido',
      sortable: isSortable('received_date'),
      cell: (row) => (
        <span className="font-mono text-muted">{row.receivedAt}</span>
      ),
    },
    {
      id: 'expiration_date',
      header: 'Vence',
      sortable: isSortable('expiration_date'),
      cell: (row) => (
        <span className="font-mono text-muted">{row.expiresAt ?? '—'}</span>
      ),
    },
    {
      id: 'initial_quantity',
      header: 'Inicial',
      align: 'right',
      cell: (row) => <span className="font-mono">{row.initialQuantity}</span>,
    },
    {
      id: 'current_quantity',
      header: 'Disponible',
      align: 'right',
      sortable: isSortable('current_quantity'),
      cell: (row) => <span className="font-mono">{row.currentQuantity}</span>,
    },
    {
      id: 'cost_price',
      header: 'Costo',
      align: 'right',
      sortable: isSortable('cost_price'),
      cell: (row) => <span className="font-mono">{row.costPrice}</span>,
    },
    {
      id: 'selling_price',
      header: 'Venta',
      align: 'right',
      sortable: isSortable('selling_price'),
      cell: (row) => <span className="font-mono">{row.sellingPrice}</span>,
    },
  ]

  if (!canDelete) {
    return baseColumns
  }

  return [
    ...baseColumns,
    {
      id: 'actions',
      header: 'Acciones',
      align: 'right',
      cell: (row) => (
        <Button
          variant="ghost"
          className="h-8 px-2 text-sm text-danger"
          aria-label={`Eliminar lote ${row.batchNumber ?? `#${row.id}`}`}
          onClick={() => onDelete(row)}
        >
          Eliminar
        </Button>
      ),
    },
  ]
}
