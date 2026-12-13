import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import type { SalesPerformanceRow } from '../types'

/**
 * `FR-REP-04`: the records table is a plain projection of `sales_records`.
 * Customer names are not part of the response (B3), so the column is omitted
 * instead of showing invented text.
 */
export const PERFORMANCE_COLUMNS: readonly DataTableColumn<SalesPerformanceRow>[] =
  [
    {
      id: 'folio',
      header: 'Folio',
      cell: (row) => row.folio,
    },
    {
      id: 'sold_at',
      header: 'Fecha',
      cell: (row) => row.soldAt,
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
      id: 'total',
      header: 'Total',
      align: 'right',
      cell: (row) => row.total,
    },
  ]
