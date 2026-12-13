import { type DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import type { SupplierRow } from '../types'
import { SupplierStatusBadge } from './SupplierStatusBadge'

type BuildSupplierColumnsOptions = {
  canWrite: boolean
  isSearching: boolean
  onEdit: (row: SupplierRow) => void
  onDelete: (row: SupplierRow) => void
}

export function buildSupplierColumns({
  canWrite,
  isSearching,
  onEdit,
  onDelete,
}: BuildSupplierColumnsOptions): DataTableColumn<SupplierRow>[] {
  const baseColumns: DataTableColumn<SupplierRow>[] = [
    {
      id: 'name',
      header: 'Proveedor',
      sortable: !isSearching,
      cell: (row) => (
        <div className="min-w-[200px]">
          <p className="font-medium text-ink">{row.name}</p>
          <p className="text-xs text-muted">{row.address ?? '—'}</p>
        </div>
      ),
    },
    {
      id: 'contact',
      header: 'Contacto',
      cell: (row) => row.contactPerson ?? '—',
    },
    {
      id: 'phone',
      header: 'Teléfono',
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
      id: 'batches',
      header: 'Lotes',
      align: 'right',
      cell: (row) => (
        <span className="font-mono text-muted">{row.batchesLabel}</span>
      ),
    },
    {
      id: 'last_entry',
      header: 'Última entrada',
      align: 'right',
      cell: (row) => (
        <span className="font-mono text-muted">{row.lastEntryLabel}</span>
      ),
    },
    {
      id: 'status',
      header: 'Estado',
      cell: (row) => <SupplierStatusBadge isActive={row.isActive} />,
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
