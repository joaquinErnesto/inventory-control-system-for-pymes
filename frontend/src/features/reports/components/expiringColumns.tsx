import { Link } from 'react-router'
import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import {
  batchDetailPath,
  lossFromBatchPath,
} from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import type { ExpiringRow } from '../types'

const URGENCY_CLASSES: Record<ExpiringRow['urgency'], string> = {
  expired: 'text-danger font-semibold',
  critical: 'text-danger',
  soon: 'text-ink',
}

/**
 * `FR-REP-03` + B4: each row links to its batch detail and offers a loss
 * action prefilled with the batch and product. Missing supplier renders `—`.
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
    id: 'supplier',
    header: 'Proveedor',
    cell: (row) => row.supplierName ?? '—',
  },
  {
    id: 'quantity',
    header: 'Cantidad',
    align: 'right',
    cell: (row) => row.quantityLabel,
  },
  {
    id: 'cost_price',
    header: 'Costo',
    align: 'right',
    cell: (row) => <span className="font-mono">{row.costPriceLabel}</span>,
  },
  {
    id: 'selling_price',
    header: 'Venta',
    align: 'right',
    cell: (row) => <span className="font-mono">{row.sellingPriceLabel}</span>,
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
  {
    id: 'actions',
    header: 'Acciones',
    align: 'right',
    cell: (row) => (
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          to={batchDetailPath(row.batchId)}
          aria-label={`Ver lote ${row.batchLabel}`}
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            'h-8 border border-line px-2 text-sm text-palm',
          )}
        >
          Ver lote
        </Link>
        <Link
          to={lossFromBatchPath(row.batchId, row.productId, row.productName)}
          aria-label={`Registrar pérdida del lote ${row.batchLabel}`}
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            'h-8 border border-line px-2 text-sm text-palm',
          )}
        >
          Registrar pérdida
        </Link>
      </div>
    ),
  },
]
