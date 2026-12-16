import { Link } from 'react-router'
import { type DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import {
  productDetailPath,
  productEditPath,
} from '../../../shared/constants/navigation'
import type { ProductRow } from '../types'
import { ProductStatusBadge } from './ProductStatusBadge'

type BuildProductColumnsOptions = {
  canWrite: boolean
  isSearching: boolean
  onDelete: (row: ProductRow) => void
}

export function buildProductColumns({
  canWrite,
  isSearching,
  onDelete,
}: BuildProductColumnsOptions): DataTableColumn<ProductRow>[] {
  const baseColumns: DataTableColumn<ProductRow>[] = [
    {
      id: 'name',
      header: 'Producto',
      sortable: !isSearching,
      cell: (row) => (
        <div className="min-w-[200px]">
          <Link
            to={productDetailPath(row.id)}
            className="font-medium text-ink transition-colors hover:text-palm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
          >
            {row.name}
          </Link>
          <p className="font-mono text-xs text-muted">{row.sku ?? '—'}</p>
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Categoría',
      cell: (row) => row.categoryName ?? '—',
    },
    {
      id: 'unit',
      header: 'Unidad',
      cell: (row) => row.unitLabel,
    },
    {
      id: 'base_price',
      header: 'Precio base',
      align: 'right',
      sortable: !isSearching,
      cell: (row) => <span className="font-mono">{row.price}</span>,
    },
    {
      id: 'stock',
      header: 'Stock',
      align: 'right',
      sortable: !isSearching,
      cell: (row) => <span className="font-mono">{row.stock}</span>,
    },
    {
      id: 'min_stock_threshold',
      header: 'Mínimo',
      align: 'right',
      sortable: !isSearching,
      cell: (row) => (
        <span className="font-mono">{row.minStockThreshold ?? '—'}</span>
      ),
    },
    {
      id: 'status',
      header: 'Estado',
      cell: (row) => <ProductStatusBadge isActive={row.isActive} />,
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
          <Link
            to={productEditPath(row.id)}
            aria-label={`Editar ${row.name}`}
            className="flex h-8 w-8 items-center justify-center rounded text-muted transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
          >
            <Icon name="edit" className="text-[18px]" />
          </Link>
          <Button
            variant="ghost"
            className="h-8 w-8 p-0"
            aria-label={`Eliminar ${row.name}`}
            onClick={() => onDelete(row)}
          >
            <Icon name="delete" className="text-[18px]" />
          </Button>
        </div>
      ),
    },
  ]
}
