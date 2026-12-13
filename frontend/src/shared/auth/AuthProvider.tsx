import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState, type PropsWithChildren } from 'react'
import { normalizeApiError } from '../api/errors'
import { queryKeys } from '../api/queryKeys'
import { LoadingScreen } from '../components/feedback/LoadingScreen'
import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext'
import { clearToken, getToken } from './tokenStorage'
import type { AuthUser } from './types'

type AuthProviderProps = PropsWithChildren<{
  loadSession: () => Promise<AuthUser | null>
}>

export function AuthProvider({ children, loadSession }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const [sessionExpired, setSessionExpired] = useState(false)
  const hasToken = getToken() !== null

  const sessionQuery = useQuery({
    queryKey: queryKeys.auth.session(),
    queryFn: async () => {
      try {
        return await loadSession()
      } catch (error) {
        if (normalizeApiError(error).status === 401) {
          clearToken()
        }

        throw error
      }
    },
    enabled: hasToken,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
  })

  const sessionError = sessionQuery.isError ? normalizeApiError(sessionQuery.error) : null
  const expiredWhileRestoring = sessionError?.status === 401
  const user = sessionQuery.data ?? null
  const isRestoring = hasToken && sessionQuery.isPending

  const signIn = useCallback(
    (nextUser: AuthUser) => {
      setSessionExpired(false)
      queryClient.setQueryData<AuthUser | null>(queryKeys.auth.session(), nextUser)
    },
    [queryClient],
  )

  const signOut = useCallback(() => {
    clearToken()
    setSessionExpired(false)
    queryClient.removeQueries({ queryKey: queryKeys.auth.session() })
  }, [queryClient])

  const expireSession = useCallback(() => {
    clearToken()
    setSessionExpired(true)
    queryClient.removeQueries({ queryKey: queryKeys.auth.session() })
  }, [queryClient])

  const status: AuthStatus = isRestoring
    ? 'loading'
    : user
      ? 'authenticated'
      : 'unauthenticated'

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      sessionExpired: sessionExpired || expiredWhileRestoring,
      signIn,
      signOut,
      expireSession,
    }),
    [
      user,
      status,
      sessionExpired,
      expiredWhileRestoring,
      signIn,
      signOut,
      expireSession,
    ],
  )

  if (status === 'loading') {
    return <LoadingScreen />
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
