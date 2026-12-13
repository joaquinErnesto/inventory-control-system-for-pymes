import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import type { ExpiringRow } from '../types'

const URGENCY_CLASSES: Record<ExpiringRow['urgency'], string> = {
  expired: 'text-danger font-semibold',
  critical: 'text-danger',
  soon: 'text-ink',
}

/**
 * `FR-REP-03` + B4: no column links to a batch or offers a loss action, because
 * the response carries no `batch_id`.
 */
export const EXPIRING_COLUMNS: readonly DataTableColumn<ExpiringRow>[] = [
  {
    id: 'product',
    header: 'Producto',
    cell: (row) => row.productName,
  },
  {
    id: 'batch',
    header: 'Lote',
    cell: (row) => row.batchLabel,
  },
  {
    id: 'quantity',
    header: 'Cantidad',
    align: 'right',
    cell: (row) => row.quantityLabel,
  },
  {
    id: 'expiration',
    header: 'Vence',
    cell: (row) => row.expiresAt,
  },
  {
    id: 'days',
    header: 'Días restantes',
    align: 'right',
    cell: (row) => (
      <span className={URGENCY_CLASSES[row.urgency]}>{row.daysLabel}</span>
    ),
  },
]
