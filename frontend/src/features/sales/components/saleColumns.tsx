import { Link } from 'react-router'
import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { saleReceiptPath } from '../../../shared/constants/navigation'
import type { SaleHistoryRow } from '../types'

/**
 * `FR-SALES-08`: the history table. Only `sold_at` and `total_amount` are
 * sortable because those are the only fields `GET /sales` supports; the rest
 * of the columns are read-only.
 */
export const SALE_COLUMNS: readonly DataTableColumn<SaleHistoryRow>[] = [
  {
    id: 'folio',
    header: 'Folio',
    cell: (row) => (
      <Link
        to={saleReceiptPath(row.id)}
        aria-label={`Ver recibo de la venta ${row.folio}`}
        className="font-mono text-sm text-palm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
      >
        {row.folio}
      </Link>
    ),
  },
  {
    id: 'sold_at',
    header: 'Fecha',
    sortable: true,
    cell: (row) => row.soldAt,
  },
  {
    id: 'customer',
    header: 'Cliente',
    cell: (row) => row.customer,
  },
  {
    id: 'cashier',
    header: 'Cajero',
    cell: (row) => row.cashier,
  },
  {
    id: 'payment_method',
    header: 'Método',
    cell: (row) => row.paymentMethod,
  },
  {
    id: 'payment_status',
    header: 'Estado',
    cell: (row) => row.paymentStatus,
  },
  {
    id: 'total_amount',
    header: 'Total',
    sortable: true,
    align: 'right',
    cell: (row) => row.total,
  },
]
