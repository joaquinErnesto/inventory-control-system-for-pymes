import { Link, useNavigate, useParams } from 'react-router'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { buttonVariants } from '../../../shared/components/ui/buttonStyles'
import { paths } from '../../../shared/constants/navigation'
import { cn } from '../../../shared/lib/cn'
import { UserForm } from '../components/UserForm'
import { EMPTY_USER_FORM, isUserRole } from '../constants'
import { userRequestErrorMessage } from '../errors'
import {
  useCreateUser,
  useUpdateUser,
  useUser,
} from '../hooks/useUsers'
import { mapUserToForm } from '../mappers'
import type { UserFormValues } from '../types'

/**
 * `FR-USR-02`: `/users/new` creates with `POST /users`; `/users/:id/edit`
 * updates with `PUT /users/{id}`, which does not accept a password.
 */
export function UserFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const isEdit = id !== undefined
  const parsedId = id === undefined ? null : Number.parseInt(id, 10)
  const userId =
    Number.isInteger(parsedId) && (parsedId ?? 0) > 0 ? parsedId : null
  const invalidId = isEdit && userId === null

  const userQuery = useUser(userId)
  const createUser = useCreateUser()
  const updateUser = useUpdateUser()

  async function handleSubmit(values: UserFormValues) {
    if (!isUserRole(values.role)) {
      return
    }

    if (isEdit && userId !== null) {
      await updateUser.mutateAsync({
        id: userId,
        payload: { username: values.username, role: values.role },
      })
    } else {
      await createUser.mutateAsync({
        username: values.username,
        role: values.role,
        password: values.password,
      })
    }

    navigate(paths.users)
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <Link
          to={paths.users}
          className="inline-flex items-center gap-1 text-sm text-muted transition-colors hover:text-ink"
        >
          <span aria-hidden="true">←</span>
          Volver a usuarios
        </Link>

        <h1 className="text-2xl font-semibold text-ink">
          {isEdit ? 'Editar usuario' : 'Nuevo usuario'}
        </h1>
        <p className="text-sm text-muted">
          {isEdit
            ? 'Actualiza el nombre de usuario y el rol. La contraseña se cambia desde la lista.'
            : 'Crea una cuenta con su rol y una contraseña inicial.'}
        </p>
      </div>

      <div className="rounded-[8px] border border-line bg-surface p-5">
        {invalidId ? (
          <div className="space-y-4">
            <Alert>El usuario solicitado no existe.</Alert>
            <Link
              to={paths.users}
              className={cn(buttonVariants(), 'h-9 px-3')}
            >
              Volver a usuarios
            </Link>
          </div>
        ) : userQuery.isError ? (
          <div className="space-y-4">
            <Alert>{userRequestErrorMessage(userQuery.error)}</Alert>
            <Button
              variant="ghost"
              className="h-9 border border-line px-3"
              onClick={() => void userQuery.refetch()}
            >
              Reintentar
            </Button>
          </div>
        ) : userQuery.isPending && isEdit ? (
          <p role="status" className="text-sm text-muted">
            Cargando usuario…
          </p>
        ) : (
          <UserForm
            key={userQuery.data?.id ?? 'new'}
            mode={isEdit ? 'edit' : 'create'}
            defaultValues={
              userQuery.data
                ? mapUserToForm(userQuery.data)
                : { ...EMPTY_USER_FORM }
            }
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </section>
  )
}
