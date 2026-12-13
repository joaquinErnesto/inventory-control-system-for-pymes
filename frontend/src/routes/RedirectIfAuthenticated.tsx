import { Navigate, Outlet } from 'react-router'
import { getToken } from '../shared/auth/tokenStorage'
import { useAuth } from '../shared/auth/useAuth'
import { homePathByRole } from '../shared/constants/navigation'

export function RedirectIfAuthenticated() {
  const { isAuthenticated, user } = useAuth()

  // The auth context can lag one render behind sign-out; the token is cleared
  // synchronously, so never bounce back to the role home after logging out.
  if (isAuthenticated && user && getToken() !== null) {
    return <Navigate to={homePathByRole(user.role)} replace />
  }

  return <Outlet />
}
