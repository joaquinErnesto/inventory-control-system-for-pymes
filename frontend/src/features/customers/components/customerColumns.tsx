import { type DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import type { CustomerRow } from '../types'

type BuildCustomerColumnsOptions = {
  canWrite: boolean
  isSearching: boolean
  onEdit: (row: CustomerRow) => void
  onDelete: (row: CustomerRow) => void
}

export function buildCustomerColumns({
  canWrite,
  isSearching,
  onEdit,
  onDelete,
}: BuildCustomerColumnsOptions): DataTableColumn<CustomerRow>[] {
  const baseColumns: DataTableColumn<CustomerRow>[] = [
    {
      id: 'name',
      header: 'Cliente',
      sortable: !isSearching,
      cell: (row) => (
        <div className="min-w-[180px]">
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-muted">{row.address ?? '—'}</p>
        </div>
      ),
    },
    {
      id: 'identification',
      header: 'Identificación',
      cell: (row) => (
        <span className="font-mono text-muted">{row.identification ?? '—'}</span>
      ),
    },
    {
      id: 'phone',
      header: 'Teléfono',
      align: 'right',
      cell: (row) => (
        <span className="font-mono text-muted">{row.phone ?? '—'}</span>
      ),
    },
    {
      id: 'email',
      header: 'Correo',
      cell: (row) =>
        row.email ? (
          <a
            href={`mailto:${row.email}`}
            className="text-palm underline decoration-line underline-offset-2 transition-colors hover:text-ink"
          >
            {row.email}
          </a>
        ) : (
          '—'
        ),
    },
    {
      id: 'purchases',
      header: 'Compras',
      align: 'right',
      cell: (row) => (
        <span className="font-mono text-muted">{row.purchasesLabel}</span>
      ),
    },
    {
      id: 'last_purchase',
      header: 'Última compra',
      align: 'right',
      cell: (row) => (
        <span className="font-mono text-muted">{row.lastPurchaseLabel}</span>
      ),
    },
    {
      id: 'total',
      header: 'Total (CUP)',
      align: 'right',
      cell: (row) => (
        <span className="font-mono text-muted">{row.totalLabel}</span>
      ),
    },
  ]

  if (!canWrite) {
    return baseColumns
  }

  return [
    ...baseColumns,
    {
      id: 'actions',
      header: 'Acciones',
      align: 'right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            className="h-8 px-2 text-sm text-palm"
            aria-label={`Editar ${row.name}`}
            onClick={() => onEdit(row)}
          >
            Editar
          </Button>
          <Button
            variant="ghost"
            className="h-8 px-2 text-sm text-danger"
            aria-label={`Eliminar ${row.name}`}
            onClick={() => onDelete(row)}
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ]
}
