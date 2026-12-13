import { type DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import type { CategoryRow } from '../types'

type BuildCategoryColumnsOptions = {
  canWrite: boolean
  onEdit: (row: CategoryRow) => void
  onDelete: (row: CategoryRow) => void
}

export function buildCategoryColumns({
  canWrite,
  onEdit,
  onDelete,
}: BuildCategoryColumnsOptions): DataTableColumn<CategoryRow>[] {
  const baseColumns: DataTableColumn<CategoryRow>[] = [
    {
      id: 'name',
      header: 'Categoría',
      sortable: true,
      cell: (row) => (
        <div className="min-w-[200px]">
          <p className="font-medium text-ink">{row.name}</p>
          {row.description ? (
            <p className="text-xs text-muted">{row.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      id: 'products',
      header: 'Productos',
      align: 'right',
      cell: (row) => (
        <span className="font-mono text-muted">{row.productsLabel}</span>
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
