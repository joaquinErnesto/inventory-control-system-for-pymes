import { createContext } from 'react'
import type { AuthUser } from './types'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

export type AuthContextValue = {
  user: AuthUser | null
  status: AuthStatus
  isAuthenticated: boolean
  sessionExpired: boolean
  signIn: (user: AuthUser) => void
  signOut: () => void
  expireSession: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
