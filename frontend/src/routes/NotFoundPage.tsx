import { Link, useLocation } from 'react-router'
import { AppLayout } from '../layouts/AppLayout'
import { useAuth } from '../shared/auth/useAuth'
import { buttonVariants } from '../shared/components/ui/buttonStyles'
import { Icon } from '../shared/components/ui/Icon'
import { homePathByRole, paths } from '../shared/constants/navigation'

type NotFoundContentProps = {
  homeTo: string
  homeLabel: string
  contactHint: boolean
}

function NotFoundContent({ homeTo, homeLabel, contactHint }: NotFoundContentProps) {
  const { pathname } = useLocation()

  return (
    <section className="max-w-xl">
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">Error 404</p>
      <h1 className="mt-2 text-2xl font-semibold text-ink">Página no encontrada</h1>
      <p className="mt-2 text-sm text-muted">
        No existe una pantalla para{' '}
        <span className="font-mono text-ink">{pathname}</span>. Revisa la dirección o vuelve a una
        sección disponible.
      </p>
      {contactHint ? (
        <p className="mt-2 text-sm text-muted">
          Si crees que es un error, contacta al administrador.
        </p>
      ) : null}
      <Link to={homeTo} className={buttonVariants({ className: 'mt-6' })}>
        <Icon name="arrow_back" className="text-base" />
        <span>{homeLabel}</span>
      </Link>
    </section>
  )
}

export function NotFoundPage() {
  const { isAuthenticated, user } = useAuth()

  if (isAuthenticated && user) {
    return (
      <AppLayout>
        <NotFoundContent
          homeTo={homePathByRole(user.role)}
          homeLabel={user.role === 'admin' ? 'Volver al panel' : 'Volver a operación'}
          contactHint={false}
        />
      </AppLayout>
    )
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper p-6">
      <div className="w-full max-w-xl rounded-lg border border-line bg-surface p-8">
        <NotFoundContent homeTo={paths.login} homeLabel="Ir a iniciar sesión" contactHint />
      </div>
    </main>
  )
}
