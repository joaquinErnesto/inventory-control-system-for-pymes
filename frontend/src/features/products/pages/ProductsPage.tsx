import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { SortOrder } from '../../../shared/api/queryKeys'
import { can } from '../../../shared/auth/permissions'
import { useAuth } from '../../../shared/auth/useAuth'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { Icon } from '../../../shared/components/ui/Icon'
import { paths } from '../../../shared/constants/navigation'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import { cn } from '../../../shared/lib/cn'
import { ProductDeleteDialog } from '../components/ProductDeleteDialog'
import { buildProductColumns } from '../components/productColumns'
import {
  DEFAULT_PRODUCT_SORT,
  PRODUCT_PAGE_SIZE,
  PRODUCT_SEARCH_DEBOUNCE_MS,
  isProductSortField,
  type ProductSortField,
} from '../constants'
import { useDeleteProduct } from '../hooks/useProductMutations'
import { useProducts, type ProductListSource } from '../hooks/useProducts'
import type { ProductRow } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: PRODUCT_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

export function ProductsPage() {
  const { user } = useAuth()
  const canWrite = user ? can(user.role, 'catalogs:write') : false

  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<ProductSortField>(DEFAULT_PRODUCT_SORT)
  const [order, setOrder] = useState<SortOrder>('asc')
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null)

  const deleteProduct = useDeleteProduct()

  const debouncedSearch = useDebouncedValue(
    search.trim(),
    PRODUCT_SEARCH_DEBOUNCE_MS,
  )
  const isSearching = debouncedSearch.length > 0

  const source = useMemo<ProductListSource>(() => {
    const skip = (page - 1) * PRODUCT_PAGE_SIZE

    if (isSearching) {
      return {
        mode: 'search',
        params: { q: debouncedSearch, skip, limit: PRODUCT_PAGE_SIZE },
      }
    }

    return {
      mode: 'list',
      params: { skip, limit: PRODUCT_PAGE_SIZE, sort, order },
    }
  }, [page, sort, order, isSearching, debouncedSearch])

  const products = useProducts(source)
  const rows = products.data?.items ?? []
  const pagination = products.data?.pagination ?? EMPTY_PAGINATION

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleSort(field: string) {
    if (isSearching || !isProductSortField(field)) {
      return
    }

    if (field === sort) {
      setOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSort(field)
      setOrder('asc')
    }

    setPage(1)
  }

  function openDelete(row: ProductRow) {
    deleteProduct.reset()
    setDeleteTarget(row)
  }

  function closeDelete() {
    setDeleteTarget(null)
    deleteProduct.reset()
  }

  function confirmDelete() {
    if (!deleteTarget) {
      return
    }

    deleteProduct.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null)

        if (rows.length === 1 && page > 1) {
          setPage(page - 1)
        }
      },
    })
  }

  const columns = buildProductColumns({
    canWrite,
    isSearching,
    onDelete: openDelete,
  })

  const emptyCopy = isSearching
    ? {
        title: 'No se encontraron productos.',
        description: 'Prueba con otro término de búsqueda.',
      }
    : {
        title: 'No hay productos registrados.',
        description: 'Cuando registres un producto aparecerá en esta lista.',
      }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Productos</h1>
          <p className="mt-1 text-sm text-muted">
            Catálogo de productos, precios y existencias.
          </p>
        </div>

        {canWrite ? (
          <Link
            to={paths.productNew}
            className={cn(buttonVariants(), 'h-9 px-4')}
          >
            <Icon name="add" className="text-[18px]" />
            Nuevo producto
          </Link>
        ) : null}
      </div>

      <DataTable
        caption="Catálogo de productos"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={products.isPending}
        isRefreshing={products.isFetching && !products.isPending}
        isError={products.isError}
        error={products.error}
        onRetry={() => void products.refetch()}
        emptyTitle={emptyCopy.title}
        emptyDescription={emptyCopy.description}
        emptyAction={
          isSearching ? (
            <Button
              variant="ghost"
              className="h-8 border border-line px-3"
              onClick={() => handleSearchChange('')}
            >
              Ver todos los productos
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="h-8 border border-line px-3"
              onClick={() => void products.refetch()}
            >
              Actualizar
            </Button>
          )
        }
        toolbar={
          <div className="max-w-sm">
            <TextField
              label="Buscar productos"
              type="search"
              value={search}
              placeholder="Nombre, SKU o descripción"
              maxLength={100}
              onChange={(event) => handleSearchChange(event.target.value)}
              trailing={
                search ? (
                  <button
                    type="button"
                    aria-label="Limpiar búsqueda"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
                    onClick={() => handleSearchChange('')}
                  >
                    <Icon name="close" className="text-[18px]" />
                  </button>
                ) : undefined
              }
            />
          </div>
        }
        sort={{ field: sort, order }}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={setPage}
      />

      {deleteTarget ? (
        <ProductDeleteDialog
          product={deleteTarget}
          isPending={deleteProduct.isPending}
          error={deleteProduct.error}
          hasError={deleteProduct.isError}
          onConfirm={confirmDelete}
          onCancel={closeDelete}
        />
      ) : null}
    </section>
  )
}
