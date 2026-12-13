import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import type { LossRow } from '../types'

/**
 * `FR-LOSS-01` + `FR-LOSS-06`: only `logged_at`, `quantity_lost` and `reason`
 * are sortable because those are the fields `GET /losses` supports. Missing
 * names render as `—`.
 */
export const LOSS_COLUMNS: readonly DataTableColumn<LossRow>[] = [
  {
    id: 'logged_at',
    header: 'Fecha',
    sortable: true,
    cell: (row) => row.loggedAt,
  },
  {
    id: 'product',
    header: 'Producto',
    cell: (row) => row.productName ?? '—',
  },
  {
    id: 'batch',
    header: 'Lote',
    cell: (row) => row.batchLabel ?? '—',
  },
  {
    id: 'quantity_lost',
    header: 'Cantidad',
    sortable: true,
    align: 'right',
    cell: (row) => row.quantityLabel,
  },
  {
    id: 'reason',
    header: 'Motivo',
    sortable: true,
    cell: (row) => row.reason,
  },
  {
    id: 'user',
    header: 'Registrado por',
    cell: (row) => row.userName ?? '—',
  },
  {
    id: 'notes',
    header: 'Notas',
    cell: (row) => row.notes ?? '—',
  },
]
