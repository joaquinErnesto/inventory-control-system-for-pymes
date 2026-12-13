import { Navigate, Outlet } from 'react-router'
import { can, type Permission } from '../shared/auth/permissions'
import { useAuth } from '../shared/auth/useAuth'
import { homePathByRole, loginPath } from '../shared/constants/navigation'

type RequirePermissionProps = {
  permission: Permission
}

export function RequirePermission({ permission }: RequirePermissionProps) {
  const { isAuthenticated, sessionExpired, user } = useAuth()

  if (!isAuthenticated || !user) {
    return <Navigate to={loginPath(sessionExpired ? 'expired' : undefined)} replace />
  }

  if (!can(user.role, permission)) {
    return <Navigate to={homePathByRole(user.role)} replace />
  }

  return <Outlet />
}
