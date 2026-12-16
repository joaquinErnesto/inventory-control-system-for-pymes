import { type DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { cn } from '../../../shared/lib/cn'
import type { MovementRow } from '../types'

const TYPE_CLASSES: Record<string, string> = {
  IN: 'bg-success/10 text-[#1F5A42]',
  OUT: 'bg-sky/10 text-sky',
  LOSS: 'bg-danger/10 text-danger',
  ADJUSTMENT: 'bg-muted/10 text-muted',
}

export const MOVEMENT_COLUMNS: DataTableColumn<MovementRow>[] = [
  {
    id: 'performed_at',
    header: 'Fecha y hora',
    sortable: true,
    cell: (row) => (
      <span className="whitespace-nowrap font-mono text-muted">
        {row.performedAt}
      </span>
    ),
  },
  {
    id: 'transaction_type',
    header: 'Tipo',
    sortable: true,
    cell: (row) => (
      <span
        className={cn(
          'inline-flex rounded-[4px] px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide',
          TYPE_CLASSES[row.transactionType] ?? 'bg-muted/10 text-muted',
        )}
      >
        {row.typeLabel}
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
    id: 'batch',
    header: 'Lote',
    cell: (row) => (
      <span className="font-mono text-muted">{row.batchLabel ?? '—'}</span>
    ),
  },
  {
    id: 'user',
    header: 'Usuario',
    cell: (row) => (
      <span className={row.userName ? 'text-ink' : 'text-muted'}>
        {row.userName ?? '—'}
      </span>
    ),
  },
  {
    id: 'quantity_changed',
    header: 'Cantidad',
    align: 'right',
    sortable: true,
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
    cell: (row) =>
      row.notes ? (
        <span className="block max-w-[220px] truncate" title={row.notes}>
          {row.notes}
        </span>
      ) : (
        <span className="text-muted">—</span>
      ),
  },
]
