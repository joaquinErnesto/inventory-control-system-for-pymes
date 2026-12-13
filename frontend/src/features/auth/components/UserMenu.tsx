import { Link } from 'react-router'
import { useAuth } from '../../../shared/auth/useAuth'
import { Icon } from '../../../shared/components/ui/Icon'
import { ROLE_LABELS } from '../../../shared/constants/enums'
import { paths } from '../../../shared/constants/navigation'
import { useEndSession } from '../hooks/useEndSession'

function initials(username: string): string {
  return username.slice(0, 2).toUpperCase()
}

export function UserMenu() {
  const { user } = useAuth()
  const endSession = useEndSession()

  if (!user) {
    return null
  }

  return (
    <div role="group" aria-label="Menú de usuario" className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="max-w-[160px] truncate text-xs font-semibold text-ink">{user.username}</p>
        <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-muted">
          {ROLE_LABELS[user.role]}
        </p>
      </div>
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-palm text-[11px] font-semibold uppercase text-paper"
      >
        {initials(user.username)}
      </span>
      <Link
        to={paths.profile}
        aria-label="Mi perfil"
        title="Mi perfil"
        className="flex h-8 w-8 items-center justify-center rounded text-muted transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
      >
        <Icon name="account_circle" className="text-[18px]" />
      </Link>
      <button
        type="button"
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        className="flex h-8 w-8 items-center justify-center rounded text-muted transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
        onClick={() => endSession()}
      >
        <Icon name="logout" className="text-[18px]" />
      </button>
    </div>
  )
}
