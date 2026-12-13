import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import type {
  SortedListParams,
  SortOrder,
} from '../../../shared/api/queryKeys'
import {
  DataTable,
  type DataTablePagination,
} from '../../../shared/components/data-table/DataTable'
import { Alert } from '../../../shared/components/feedback/Alert'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { buildUserColumns } from '../components/userColumns'
import { UserPasswordDialog } from '../components/UserPasswordDialog'
import {
  DEFAULT_USER_SORT,
  USER_PAGE_SIZE,
  isUserSortField,
  type UserSortField,
} from '../constants'
import { useUsers } from '../hooks/useUsers'
import type { UserRow } from '../types'

const EMPTY_PAGINATION: DataTablePagination = {
  page: 1,
  pageSize: USER_PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
}

/**
 * `FR-USR-01`: paginated, sorted and admin-only. There is no session column
 * (P1) and no search control, because `GET /users/search/` is still captured
 * by `/{user_id}` (B6). `FR-USR-03`: the password dialog opens from the row.
 */
export function UsersPage() {
  const [page, setPage] = useState(1)
  const [sort, setSort] = useState<UserSortField>(DEFAULT_USER_SORT)
  const [order, setOrder] = useState<SortOrder>('desc')
  const [passwordTarget, setPasswordTarget] = useState<UserRow | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const params = useMemo<SortedListParams>(
    () => ({
      skip: (page - 1) * USER_PAGE_SIZE,
      limit: USER_PAGE_SIZE,
      sort,
      order,
    }),
    [page, sort, order],
  )

  const users = useUsers(params)

  const rows = users.data?.items ?? []
  const pagination = users.data?.pagination ?? EMPTY_PAGINATION

  const columns = useMemo(
    () => buildUserColumns((row) => setPasswordTarget(row)),
    [],
  )

  const totalLabel =
    pagination.totalItems === 1
      ? '1 usuario registrado'
      : `${pagination.totalItems} usuarios registrados`

  function handleSort(field: string) {
    if (!isUserSortField(field)) {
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

  function handlePasswordSuccess() {
    setPasswordTarget(null)
    setFeedback('Contraseña actualizada.')
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Usuarios</h1>
          <p className="mt-1 text-sm text-muted">
            {users.data
              ? totalLabel
              : 'Cuentas con acceso al sistema: rol y fecha de creación.'}
          </p>
          <p className="mt-1 text-sm text-muted">
            La búsqueda de usuarios todavía no está disponible en la API (B6).
          </p>
        </div>

        <Link
          to={paths.usersNew}
          className={cn(buttonVariants({ variant: 'primary' }), 'px-4')}
        >
          Nuevo usuario
        </Link>
      </div>

      {feedback ? <Alert variant="info">{feedback}</Alert> : null}

      <DataTable
        caption="Usuarios registrados"
        columns={columns}
        rows={rows}
        getRowId={(row) => row.id}
        isLoading={users.isPending}
        isRefreshing={users.isFetching && !users.isPending}
        isError={users.isError}
        error={users.error}
        onRetry={() => void users.refetch()}
        emptyTitle="No hay usuarios registrados."
        emptyDescription="Crea la primera cuenta para que alguien pueda iniciar sesión."
        emptyAction={
          <Link
            to={paths.usersNew}
            className={cn(
              buttonVariants({ variant: 'ghost' }),
              'h-8 border border-line px-3',
            )}
          >
            Crear el primer usuario
          </Link>
        }
        sort={{ field: sort, order }}
        onSort={handleSort}
        pagination={pagination}
        onPageChange={setPage}
      />

      {passwordTarget ? (
        <UserPasswordDialog
          user={passwordTarget}
          onClose={() => setPasswordTarget(null)}
          onSuccess={handlePasswordSuccess}
        />
      ) : null}
    </section>
  )
}
