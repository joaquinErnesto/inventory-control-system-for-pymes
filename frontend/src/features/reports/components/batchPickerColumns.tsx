import { Link } from 'react-router'
import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { batchAuditReportPath } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import type { BatchPickerRow } from '../types'

/**
 * `FR-REP-07`: each row opens the audit report for that batch. No product
 * column is offered because `GET /batches` only returns `product_id` (B3).
 */
export const BATCH_PICKER_COLUMNS: readonly DataTableColumn<BatchPickerRow>[] =
  [
    {
      id: 'batch',
      header: 'Lote',
      cell: (row) => (
        <span className="font-mono font-medium text-ink">{row.batchLabel}</span>
      ),
    },
    {
      id: 'current_quantity',
      header: 'Disponible',
      align: 'right',
      cell: (row) => <span className="font-mono">{row.currentQuantity}</span>,
    },
    {
      id: 'expiration_date',
      header: 'Vence',
      cell: (row) => (
        <span className="font-mono text-muted">{row.expiresAt ?? '—'}</span>
      ),
    },
    {
      id: 'received_date',
      header: 'Recibido',
      cell: (row) => (
        <span className="font-mono text-muted">{row.receivedAt}</span>
      ),
    },
    {
      id: 'actions',
      header: 'Acciones',
      align: 'right',
      cell: (row) => (
        <Link
          to={batchAuditReportPath(row.id)}
          aria-label={`Ver auditoría del lote ${row.batchLabel}`}
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            'h-8 px-2 text-sm text-palm',
          )}
        >
          Ver auditoría
        </Link>
      ),
    },
  ]
