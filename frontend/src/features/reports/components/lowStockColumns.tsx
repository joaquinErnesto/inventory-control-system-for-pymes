import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { formatCount } from '../../../shared/lib/counts'
import type { LowStockRow } from '../types'

/**
 * `FR-REP-02`: the report has no category or last-entry field (B7), so both
 * columns stay visible with `—` instead of being invented.
 */
export const LOW_STOCK_COLUMNS: readonly DataTableColumn<LowStockRow>[] = [
  {
    id: 'product',
    header: 'Producto',
    cell: (row) => row.productName,
  },
  {
    id: 'current_stock',
    header: 'Stock actual',
    align: 'right',
    cell: (row) => formatCount(row.currentStock),
  },
  {
    id: 'min_threshold',
    header: 'Mínimo',
    align: 'right',
    cell: (row) => formatCount(row.minThreshold),
  },
  {
    id: 'shortage',
    header: 'Faltante',
    align: 'right',
    cell: (row) => row.shortage,
  },
  {
    id: 'status',
    header: 'Estado',
    cell: (row) => (
      <span
        className={
          row.status === 'reorder' ? 'text-danger' : 'text-muted'
        }
      >
        {row.statusLabel}
      </span>
    ),
  },
  {
    id: 'category',
    header: 'Categoría',
    cell: () => '—',
  },
  {
    id: 'last_entry',
    header: 'Última entrada',
    cell: () => '—',
  },
]
