import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { cn } from '../../../shared/lib/cn'
import type { BatchAuditRow } from '../types'

/**
 * `FR-REP-07`: the trail is shown chronologically with the running balance
 * computed in `shared/lib/batchAudit`.
 */
export const BATCH_AUDIT_COLUMNS: readonly DataTableColumn<BatchAuditRow>[] = [
  {
    id: 'performed_at',
    header: 'Fecha y hora',
    cell: (row) => (
      <span className="font-mono text-xs text-muted">{row.performedAt}</span>
    ),
  },
  {
    id: 'type',
    header: 'Tipo',
    cell: (row) => row.typeLabel,
  },
  {
    id: 'quantity',
    header: 'Cambio',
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
        {row.quantityLabel}
      </span>
    ),
  },
  {
    id: 'notes',
    header: 'Notas',
    cell: (row) => <span className="text-muted">{row.notes ?? '—'}</span>,
  },
  {
    id: 'balance',
    header: 'Saldo',
    align: 'right',
    cell: (row) => (
      <span className="font-mono text-ink">{row.balanceLabel}</span>
    ),
  },
]
