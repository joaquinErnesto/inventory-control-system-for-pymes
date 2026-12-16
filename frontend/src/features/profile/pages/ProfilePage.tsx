import { useState } from 'react'
import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { PASSWORD_MIN_LENGTH } from '../../../shared/constants/validation'
import { OwnPasswordDialog } from '../components/OwnPasswordDialog'
import { useProfile } from '../hooks/useProfile'

/**
 * `FR-PROF-01`: real `GET /users/me` fields only (id, username, role,
 * created_at); the preference blocks with no backend were removed.
 * `FR-PROF-02` / B8: the self-service password change is enabled and sends
 * `current_password` + `new_password` to `PUT /users/me/password`.
 */
export function ProfilePage() {
  const profile = useProfile()
  const [isPasswordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [passwordChanged, setPasswordChanged] = useState(false)

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-ink">Mi perfil</h1>
        <p className="mt-1 text-sm text-muted">
          Datos de tu cuenta. La información se lee del servidor cada vez que
          abres esta página.
        </p>
      </header>

      {profile.isPending ? (
        <p role="status" className="text-sm text-muted">
          Cargando perfil…
        </p>
      ) : null}

      {profile.isError ? (
        <div className="space-y-2">
          <Alert>{requestErrorMessage(profile.error)}</Alert>
          <Button
            variant="ghost"
            className="h-8 px-0 text-sm text-palm"
            onClick={() => void profile.refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : null}

      {profile.data ? (
        <>
          <section
            aria-label="Datos de la cuenta"
            className="rounded-[8px] border border-line bg-surface p-5"
          >
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">
                  Usuario
                </dt>
                <dd className="mt-1 font-mono text-sm text-ink">
                  {profile.data.username}
                </dd>
              </div>

              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">
                  Rol
                </dt>
                <dd className="mt-1 text-sm text-ink">{profile.data.role}</dd>
              </div>

              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">
                  Identificador
                </dt>
                <dd className="mt-1 font-mono text-sm text-ink">
                  #{profile.data.id}
                </dd>
              </div>

              <div>
                <dt className="text-xs uppercase tracking-wider text-muted">
                  Creado
                </dt>
                <dd className="mt-1 text-sm text-ink">
                  {profile.data.createdAt}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-label="Seguridad"
            className="space-y-3 rounded-[8px] border border-line bg-surface p-5"
          >
            <h2 className="text-base font-semibold text-ink">Contraseña</h2>

            {passwordChanged ? (
              <p role="status" className="text-sm text-palm">
                Contraseña actualizada.
              </p>
            ) : null}

            <p className="text-sm text-muted">
              Cambia tu contraseña confirmando la actual. La nueva debe tener al
              menos {PASSWORD_MIN_LENGTH} caracteres.
            </p>

            <Button
              onClick={() => {
                setPasswordChanged(false)
                setPasswordDialogOpen(true)
              }}
            >
              Cambiar contraseña
            </Button>
          </section>

          <p className="text-sm text-muted">
            Las preferencias de la cuenta se retiraron porque la API no las
            expone.
          </p>

          {isPasswordDialogOpen ? (
            <OwnPasswordDialog
              onClose={() => setPasswordDialogOpen(false)}
              onSuccess={() => {
                setPasswordDialogOpen(false)
                setPasswordChanged(true)
              }}
            />
          ) : null}
        </>
      ) : null}
    </section>
  )
}
