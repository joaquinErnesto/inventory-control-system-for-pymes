import { useId } from 'react'
import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { useProfile } from '../hooks/useProfile'

/**
 * `FR-PROF-01`: real `GET /users/me` fields only (id, username, role,
 * created_at); the preference blocks with no backend were removed.
 * `FR-PROF-02`: the self-service password change stays disabled with the
 * reason until `PUT /users/me/password` exists (B8).
 */
export function ProfilePage() {
  const passwordHelpId = useId()
  const profile = useProfile()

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

            <p id={passwordHelpId} className="text-sm text-muted">
              La API solo permite que un administrador cambie contraseñas (B8).
              El cambio desde tu propio perfil estará disponible cuando exista
              el cambio de contraseña propia.
            </p>

            <Button disabled aria-describedby={passwordHelpId}>
              Cambiar contraseña
            </Button>
          </section>

          <p className="text-sm text-muted">
            Las preferencias de la cuenta se retiraron porque la API no las
            expone.
          </p>
        </>
      ) : null}
    </section>
  )
}
