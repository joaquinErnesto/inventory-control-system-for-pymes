import { Navigate } from 'react-router'
import { useAuth } from '../shared/auth/useAuth'
import { homePathByRole, loginPath } from '../shared/constants/navigation'

export function HomeRedirect() {
  const { isAuthenticated, sessionExpired, user } = useAuth()

  if (isAuthenticated && user) {
    return <Navigate to={homePathByRole(user.role)} replace />
  }

  return <Navigate to={loginPath(sessionExpired ? 'expired' : undefined)} replace />
}
