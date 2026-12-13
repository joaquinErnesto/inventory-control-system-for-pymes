import type { AuthContextValue } from '../shared/auth/authContext'
import type { UserRole } from '../shared/auth/types'

export function authContextValue(role: UserRole): AuthContextValue {
  return {
    user: {
      id: role === 'admin' ? 1 : 2,
      username: `${role}_test`,
      role,
    },
    status: 'authenticated',
    isAuthenticated: true,
    sessionExpired: false,
    signIn: () => {},
    signOut: () => {},
    expireSession: () => {},
  }
}
