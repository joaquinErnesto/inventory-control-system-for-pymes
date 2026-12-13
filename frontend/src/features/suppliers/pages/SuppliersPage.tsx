import { useMemo, useState } from 'react'
import type { SortOrder } from '../../../shared/api/queryKeys'
import { can } from '../../../shared/auth/permissions'
import { useAuth } from '../../../shared/auth/useAuth'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { ConfirmDialog } from '../../../shared/components/dialog/ConfirmDialog'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import {
  DEFAULT_SUPPLIER_SORT,
  SUPPLIER_PAGE_SIZE,
  SUPPLIER_SEARCH_DEBOUNCE_MS,
  isSupplierSortField,
  type SupplierSortField,
} from '../constants'
import { buildSupplierColumns } from '../components/supplierColumns'
import { SupplierFormDialog } from '../components/SupplierFormDialog'
import { supplierRequestErrorMessage } from '../errors'
import {
  useCreateSupplier,
  useDeleteSupplier,
  useSuppliers,
  useUpdateSupplier,
  type SupplierListSource,
} from '../hooks/useSuppliers'
import { mapSupplierRowToForm } from '../mappers'
import type { SupplierFormValues, SupplierRow } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: SUPPLIER_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; supplier: SupplierRow }

export function SuppliersPage() {
  const { user } = useAuth()
  const canWrite = user ? can(user.role, 'catalogs:write') : false

  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<SupplierSortField>(DEFAULT_SUPPLIER_SORT)
  const [order, setOrder] = useState<SortOrder>('asc')
  const [search, setSearch] = useState('')
  const [formState, setFormState] = useState<FormState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SupplierRow | null>(null)

  const createSupplier = useCreateSupplier()
  const updateSupplier = useUpdateSupplier()
  const deleteSupplier = useDeleteSupplier()

  const debouncedSearch = useDebouncedValue(
    search.trim(),
    SUPPLIER_SEARCH_DEBOUNCE_MS,
  )
  const isSearching = debouncedSearch.length > 0

  const source = useMemo<SupplierListSource>(() => {
    const skip = (page - 1) * SUPPLIER_PAGE_SIZE

    if (isSearching) {
      return {
        mode: 'search',
        params: { q: debouncedSearch, skip, limit: SUPPLIER_PAGE_SIZE },
      }
    }

    return {
      mode: 'list',
      params: { skip, limit: SUPPLIER_PAGE_SIZE, sort, order },
    }
  }, [page, sort, order, isSearching, debouncedSearch])

  const suppliers = useSuppliers(source)
  const rows = suppliers.data?.items ?? []
  const pagination = suppliers.data?.pagination ?? EMPTY_PAGINATION

  const totalLabel =
    pagination.totalItems === 1
      ? '1 proveedor registrado'
      : `${pagination.totalItems} proveedores registrados`

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleSort(field: string) {
    if (isSearching || !isSupplierSortField(field)) {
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

  function closeForm() {
    setFormState(null)
    createSupplier.reset()
    updateSupplier.reset()
  }

  function openCreate() {
    createSupplier.reset()
    updateSupplier.reset()
    setFormState({ mode: 'create' })
  }

  function openEdit(supplier: SupplierRow) {
    createSupplier.reset()
    updateSupplier.reset()
    setFormState({ mode: 'edit', supplier })
  }

  async function handleSubmit(values: SupplierFormValues) {
    if (formState?.mode === 'edit') {
      await updateSupplier.mutateAsync({
        id: formState.supplier.id,
        values,
      })
    } else {
      await createSupplier.mutateAsync(values)
    }

    setFormState(null)

    if (formState?.mode === 'create') {
      setPage(1)
    }
  }

  function openDelete(supplier: SupplierRow) {
    deleteSupplier.reset()
    setDeleteTarget(supplier)
  }

  function closeDelete() {
    setDeleteTarget(null)
    deleteSupplier.reset()
  }

  function confirmDelete() {
    if (!deleteTarget) {
      return
    }

    deleteSupplier.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null)

        if (rows.length === 1 && page > 1) {
          setPage(page - 1)
        }
      },
    })
  }

  const columns = buildSupplierColumns({
    canWrite,
    isSearching,
    onEdit: openEdit,
    onDelete: openDelete,
  })

  const emptyCopy = isSearching
    ? {
        title: 'No se encontraron proveedores.',
        description: 'Prueba con otro término de búsqueda.',
      }
    : {
        title: 'No hay proveedores registrados.',
        description: 'Cuando registres un proveedor aparecerá en esta lista.',
      }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Proveedores</h1>
          <p className="mt-1 text-sm text-muted">
            {suppliers.data
              ? totalLabel
              : 'Directorio de proveedores de inventario.'}
          </p>
        </div>

        {canWrite ? (
          <Button className="h-9 px-4" onClick={openCreate}>
            <Icon name="add" className="text-[18px]" />
            Nuevo proveedor
          </Button>
        ) : null}
      </div>

      <DataTable
        caption="Directorio de proveedores"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={suppliers.isPending}
        isRefreshing={suppliers.isFetching && !suppliers.isPending}
        isError={suppliers.isError}
        error={suppliers.error}
        onRetry={() => void suppliers.refetch()}
        emptyTitle={emptyCopy.title}
        emptyDescription={emptyCopy.description}
        emptyAction={
          isSearching ? (
            <Button
              variant="ghost"
              className="h-8 border border-line px-3"
              onClick={() => handleSearchChange('')}
            >
              Ver todos los proveedores
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="h-8 border border-line px-3"
              onClick={() => void suppliers.refetch()}
            >
              Actualizar
            </Button>
          )
        }
        toolbar={
          <div className="max-w-sm">
            <TextField
              label="Buscar proveedores"
              type="search"
              value={search}
              placeholder="Nombre, contacto, teléfono o correo"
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

      <p className="flex items-start gap-2 text-sm text-muted">
        <Icon name="info" className="mt-0.5 text-[18px]" />
        Los lotes recibidos y la última entrada no están disponibles todavía
        (B7).
      </p>

      {formState ? (
        <SupplierFormDialog
          mode={formState.mode}
          defaultValues={
            formState.mode === 'edit'
              ? mapSupplierRowToForm(formState.supplier)
              : {
                  name: '',
                  contact_person: '',
                  phone: '',
                  email: '',
                  address: '',
                  is_active: true,
                }
          }
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Eliminar proveedor"
          description={
            <>
              ¿Seguro que quieres eliminar{' '}
              <strong className="text-ink">{deleteTarget.name}</strong>? Esta
              acción no se puede deshacer.
            </>
          }
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          isPending={deleteSupplier.isPending}
          error={
            deleteSupplier.isError
              ? supplierRequestErrorMessage(deleteSupplier.error)
              : null
          }
          onConfirm={confirmDelete}
          onCancel={closeDelete}
        />
      ) : null}
    </section>
  )
}
