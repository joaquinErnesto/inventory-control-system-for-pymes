import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../shared/auth/useAuth'
import { loginPath } from '../shared/constants/navigation'

export function RequireAuth() {
  const { isAuthenticated, sessionExpired } = useAuth()

  if (!isAuthenticated) {
    return <Navigate to={loginPath(sessionExpired ? 'expired' : undefined)} replace />
  }

  return <Outlet />
}
