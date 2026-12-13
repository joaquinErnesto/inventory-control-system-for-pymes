import { useMemo, useState } from 'react'
import type { SortOrder } from '../../../shared/api/queryKeys'
import { can } from '../../../shared/auth/permissions'
import { useAuth } from '../../../shared/auth/useAuth'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue'
import {
  CUSTOMER_PAGE_SIZE,
  CUSTOMER_SEARCH_DEBOUNCE_MS,
  CUSTOMER_SEARCH_LIMIT,
  DEFAULT_CUSTOMER_SORT,
  isCustomerSortField,
  type CustomerSortField,
} from '../constants'
import { buildCustomerColumns } from '../components/customerColumns'
import { CustomerDialogs } from '../components/CustomerDialogs'
import { CustomerSearchField } from '../components/CustomerSearchField'
import { customerRequestErrorMessage } from '../errors'
import {
  useCreateCustomer,
  useCustomers,
  useDeleteCustomer,
  useUpdateCustomer,
  type CustomerListSource,
} from '../hooks/useCustomers'
import type {
  CustomerFormState,
  CustomerFormValues,
  CustomerRow,
} from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: CUSTOMER_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

type FormState = CustomerFormState

export function CustomersPage() {
  const { user } = useAuth()
  const canWrite = user ? can(user.role, 'catalogs:write') : false

  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<CustomerSortField>(DEFAULT_CUSTOMER_SORT)
  const [order, setOrder] = useState<SortOrder>('asc')
  const [search, setSearch] = useState('')
  const [formState, setFormState] = useState<FormState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null)

  const createCustomer = useCreateCustomer()
  const updateCustomer = useUpdateCustomer()
  const deleteCustomer = useDeleteCustomer()

  const debouncedSearch = useDebouncedValue(
    search.trim(),
    CUSTOMER_SEARCH_DEBOUNCE_MS,
  )
  const isSearching = debouncedSearch.length > 0

  const source = useMemo<CustomerListSource>(() => {
    if (isSearching) {
      return {
        mode: 'search',
        params: {
          q: debouncedSearch,
          skip: (page - 1) * CUSTOMER_SEARCH_LIMIT,
          limit: CUSTOMER_SEARCH_LIMIT,
        },
      }
    }

    return {
      mode: 'list',
      params: {
        skip: (page - 1) * CUSTOMER_PAGE_SIZE,
        limit: CUSTOMER_PAGE_SIZE,
        sort,
        order,
      },
    }
  }, [page, sort, order, isSearching, debouncedSearch])

  const customers = useCustomers(source)
  const rows = customers.data?.items ?? []
  const pagination = customers.data?.pagination ?? EMPTY_PAGINATION

  const totalLabel =
    pagination.totalItems === 1
      ? '1 cliente registrado'
      : `${pagination.totalItems} clientes registrados`

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleSort(field: string) {
    if (isSearching || !isCustomerSortField(field)) {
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

  function resetMutations() {
    createCustomer.reset()
    updateCustomer.reset()
  }

  function closeForm() {
    setFormState(null)
    resetMutations()
  }

  function openCreate() {
    resetMutations()
    setFormState({ mode: 'create' })
  }

  function openEdit(customer: CustomerRow) {
    resetMutations()
    setFormState({ mode: 'edit', customer })
  }

  async function handleSubmit(values: CustomerFormValues) {
    if (formState?.mode === 'edit') {
      await updateCustomer.mutateAsync({
        id: formState.customer.id,
        values,
      })
    } else {
      await createCustomer.mutateAsync(values)
    }

    setFormState(null)

    if (formState?.mode === 'create') {
      setPage(1)
    }
  }

  function openDelete(customer: CustomerRow) {
    deleteCustomer.reset()
    setDeleteTarget(customer)
  }

  function closeDelete() {
    setDeleteTarget(null)
    deleteCustomer.reset()
  }

  function confirmDelete() {
    if (!deleteTarget) {
      return
    }

    deleteCustomer.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null)

        if (rows.length === 1 && page > 1) {
          setPage(page - 1)
        }
      },
    })
  }

  const columns = buildCustomerColumns({
    canWrite,
    isSearching,
    onEdit: openEdit,
    onDelete: openDelete,
  })

  const emptyCopy = isSearching
    ? {
        title: 'No se encontraron clientes.',
        description: 'Prueba con otro término de búsqueda.',
      }
    : {
        title: 'No hay clientes registrados.',
        description: 'Cuando registres un cliente aparecerá en esta lista.',
      }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Clientes</h1>
          <p className="mt-1 text-sm text-muted">
            {customers.data
              ? totalLabel
              : 'Directorio de clientes registrados.'}
          </p>
        </div>

        {canWrite ? (
          <Button className="h-9 px-4" onClick={openCreate}>
            <Icon name="add" className="text-[18px]" />
            Nuevo cliente
          </Button>
        ) : null}
      </div>

      <DataTable
        caption="Directorio de clientes"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={customers.isPending}
        isRefreshing={customers.isFetching && !customers.isPending}
        isError={customers.isError}
        error={customers.error}
        onRetry={() => void customers.refetch()}
        emptyTitle={emptyCopy.title}
        emptyDescription={emptyCopy.description}
        emptyAction={
          isSearching ? (
            <Button
              variant="ghost"
              className="h-8 border border-line px-3"
              onClick={() => handleSearchChange('')}
            >
              Ver todos los clientes
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="h-8 border border-line px-3"
              onClick={() => void customers.refetch()}
            >
              Actualizar
            </Button>
          )
        }
        toolbar={
          <CustomerSearchField
            value={search}
            onChange={handleSearchChange}
          />
        }
        sort={{ field: sort, order }}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={setPage}
      />

      <p className="flex items-start gap-2 text-sm text-muted">
        <Icon name="info" className="mt-0.5 text-[18px]" />
        Las compras, la última compra y el total no están disponibles todavía
        (B7).
      </p>

      <CustomerDialogs
        formState={formState}
        deleteTarget={deleteTarget}
        isDeleting={deleteCustomer.isPending}
        deleteError={
          deleteCustomer.isError
            ? customerRequestErrorMessage(deleteCustomer.error)
            : null
        }
        onSubmit={handleSubmit}
        onCloseForm={closeForm}
        onConfirmDelete={confirmDelete}
        onCancelDelete={closeDelete}
      />
    </section>
  )
}
