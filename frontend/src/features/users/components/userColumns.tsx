import { Link } from 'react-router'
import type { DataTableColumn } from '../../../shared/components/data-table/DataTable'
import { Button } from '../../../shared/components/ui/Button'
import { userEditPath } from '../../../shared/constants/navigation'
import type { UserRow } from '../types'

/**
 * `FR-USR-01`: only `username` and `created_at` are sortable, matching
 * `GET /users`. There is no "Sesión" column (P1).
 *
 * `FR-USR-04`: sorting is disabled while a search is active because
 * `GET /users/search/` only accepts `q`, `skip` and `limit`.
 *
 * `FR-USR-03`: the password action lives in the row so the admin can change
 * another user's password without leaving the list.
 */
export function buildUserColumns(
  onChangePassword: (row: UserRow) => void,
  isSearching: boolean,
): readonly DataTableColumn<UserRow>[] {
  return [
    {
      id: 'username',
      header: 'Usuario',
      sortable: !isSearching,
      cell: (row) => <span className="font-mono">{row.username}</span>,
    },
    {
      id: 'role',
      header: 'Rol',
      cell: (row) => row.role,
    },
    {
      id: 'created_at',
      header: 'Creado',
      sortable: !isSearching,
      cell: (row) => row.createdAt,
    },
    {
      id: 'actions',
      header: 'Acciones',
      align: 'right',
      cell: (row) => (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            to={userEditPath(row.id)}
            aria-label={`Editar ${row.username}`}
            className="text-sm text-palm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
          >
            Editar
          </Link>
          <Button
            variant="ghost"
            className="h-8 border border-line px-2 text-sm"
            aria-label={`Cambiar contraseña de ${row.username}`}
            onClick={() => onChangePassword(row)}
          >
            Contraseña
          </Button>
        </div>
      ),
    },
  ]
}
