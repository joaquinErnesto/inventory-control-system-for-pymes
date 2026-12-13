import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../../shared/auth/useAuth'
import { loginPath } from '../../../shared/constants/navigation'

export function useEndSession() {
  const { signOut, expireSession } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useCallback(
    (reason?: 'expired') => {
      if (reason === 'expired') {
        expireSession()
      } else {
        signOut()
      }

      queryClient.clear()
      navigate(loginPath(reason), { replace: true })
    },
    [expireSession, navigate, queryClient, signOut],
  )
}
