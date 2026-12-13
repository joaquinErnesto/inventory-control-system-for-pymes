import { useMutation } from '@tanstack/react-query'
import { useAuth } from '../../../shared/auth/useAuth'
import { clearToken, setToken } from '../../../shared/auth/tokenStorage'
import { mapCurrentUser } from '../mappers'
import { fetchCurrentUser, requestToken } from '../services/authService'
import type { LoginCredentials } from '../types'

export function useLogin() {
  const { signIn } = useAuth()

  return useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      const token = await requestToken(credentials)
      setToken(token.access_token)

      try {
        const currentUser = await fetchCurrentUser()

        return mapCurrentUser(currentUser)
      } catch (error) {
        clearToken()
        throw error
      }
    },
    onSuccess: (user) => {
      signIn(user)
    },
  })
}
