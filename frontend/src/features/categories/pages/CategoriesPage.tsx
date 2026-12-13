import { useMemo, useState } from 'react'
import type { SortOrder } from '../../../shared/api/queryKeys'
import { can } from '../../../shared/auth/permissions'
import { useAuth } from '../../../shared/auth/useAuth'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { ConfirmDialog } from '../../../shared/components/dialog/ConfirmDialog'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import {
  CATEGORY_PAGE_SIZE,
  DEFAULT_CATEGORY_SORT,
  isCategorySortField,
  type CategorySortField,
} from '../constants'
import { buildCategoryColumns } from '../components/categoryColumns'
import { CategoryFormDialog } from '../components/CategoryFormDialog'
import { categoryDeleteErrorMessage } from '../errors'
import {
  useCategoriesList,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '../hooks/useCategories'
import { mapCategoryToForm } from '../mappers'
import type { CategoryFormValues, CategoryRow } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: CATEGORY_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

type FormState =
  | { mode: 'create' }
  | { mode: 'edit'; category: CategoryRow }

export function CategoriesPage() {
  const { user } = useAuth()
  const canWrite = user ? can(user.role, 'catalogs:write') : false

  const [page, setPage] = useState(1)
  const [sort] = useState<CategorySortField>(DEFAULT_CATEGORY_SORT)
  const [order, setOrder] = useState<SortOrder>('asc')
  const [formState, setFormState] = useState<FormState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null)

  const createCategory = useCreateCategory()
  const updateCategory = useUpdateCategory()
  const deleteCategory = useDeleteCategory()

  const params = useMemo(
    () => ({
      skip: (page - 1) * CATEGORY_PAGE_SIZE,
      limit: CATEGORY_PAGE_SIZE,
      sort,
      order,
    }),
    [page, sort, order],
  )

  const categories = useCategoriesList(params)
  const rows = categories.data?.items ?? []
  const pagination = categories.data?.pagination ?? EMPTY_PAGINATION

  const totalLabel =
    pagination.totalItems === 1
      ? '1 categoría registrada'
      : `${pagination.totalItems} categorías registradas`

  function handleSort(field: string) {
    if (!isCategorySortField(field) || field !== sort) {
      return
    }

    setOrder((current) => (current === 'asc' ? 'desc' : 'asc'))
    setPage(1)
  }

  function closeForm() {
    setFormState(null)
    createCategory.reset()
    updateCategory.reset()
  }

  function openCreate() {
    createCategory.reset()
    updateCategory.reset()
    setFormState({ mode: 'create' })
  }

  function openEdit(category: CategoryRow) {
    createCategory.reset()
    updateCategory.reset()
    setFormState({ mode: 'edit', category })
  }

  async function handleSubmit(values: CategoryFormValues) {
    if (formState?.mode === 'edit') {
      await updateCategory.mutateAsync({
        id: formState.category.id,
        values,
      })
    } else {
      await createCategory.mutateAsync(values)
    }

    setFormState(null)

    if (formState?.mode === 'create') {
      setPage(1)
    }
  }

  function openDelete(category: CategoryRow) {
    deleteCategory.reset()
    setDeleteTarget(category)
  }

  function closeDelete() {
    setDeleteTarget(null)
    deleteCategory.reset()
  }

  function confirmDelete() {
    if (!deleteTarget) {
      return
    }

    deleteCategory.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null)

        if (rows.length === 1 && page > 1) {
          setPage(page - 1)
        }
      },
    })
  }

  const columns = buildCategoryColumns({
    canWrite,
    onEdit: openEdit,
    onDelete: openDelete,
  })

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Categorías</h1>
          <p className="mt-1 text-sm text-muted">
            {categories.data
              ? totalLabel
              : 'Catálogo de categorías de productos.'}
          </p>
        </div>

        {canWrite ? (
          <Button className="h-9 px-4" onClick={openCreate}>
            <Icon name="add" className="text-[18px]" />
            Nueva categoría
          </Button>
        ) : null}
      </div>

      <DataTable
        caption="Catálogo de categorías"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={categories.isPending}
        isRefreshing={categories.isFetching && !categories.isPending}
        isError={categories.isError}
        error={categories.error}
        onRetry={() => void categories.refetch()}
        emptyTitle="No hay categorías registradas."
        emptyDescription="Cuando registres una categoría aparecerá en esta lista."
        emptyAction={
          <Button
            variant="ghost"
            className="h-8 border border-line px-3"
            onClick={() => void categories.refetch()}
          >
            Actualizar
          </Button>
        }
        sort={{ field: sort, order }}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={setPage}
      />

      <p className="flex items-start gap-2 text-sm text-muted">
        <Icon name="info" className="mt-0.5 text-[18px]" />
        Solo puedes eliminar una categoría que no tenga productos asociados.
      </p>

      {formState ? (
        <CategoryFormDialog
          mode={formState.mode}
          defaultValues={
            formState.mode === 'edit'
              ? mapCategoryToForm(formState.category)
              : { name: '', description: '' }
          }
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="Eliminar categoría"
          description={
            <>
              ¿Seguro que quieres eliminar{' '}
              <strong className="text-ink">{deleteTarget.name}</strong>? Esta
              acción no se puede deshacer.
            </>
          }
          confirmLabel="Eliminar"
          pendingLabel="Eliminando…"
          isPending={deleteCategory.isPending}
          error={
            deleteCategory.isError
              ? categoryDeleteErrorMessage(deleteCategory.error)
              : null
          }
          onConfirm={confirmDelete}
          onCancel={closeDelete}
        />
      ) : null}
    </section>
  )
}
