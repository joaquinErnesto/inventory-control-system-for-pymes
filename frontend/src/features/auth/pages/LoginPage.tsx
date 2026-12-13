import { useNavigate, useSearchParams } from 'react-router'
import { Alert } from '../../../shared/components/feedback/Alert'
import { homePathByRole } from '../../../shared/constants/navigation'
import { LoginForm } from '../components/LoginForm'
import { mapLoginError } from '../errors'
import { useLogin } from '../hooks/useLogin'
import type { LoginFormValues } from '../validators/loginSchema'

export function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const login = useLogin()

  async function handleLogin(values: LoginFormValues) {
    const user = await login.mutateAsync(values)
    navigate(homePathByRole(user.role), { replace: true })
  }

  const sessionExpired = searchParams.get('reason') === 'expired' && !login.error

  return (
    <LoginForm
      onSubmit={handleLogin}
      isPending={login.isPending}
      errorMessage={login.error ? mapLoginError(login.error) : null}
      notice={
        sessionExpired ? (
          <Alert variant="info">Tu sesión expiró. Inicia sesión de nuevo.</Alert>
        ) : null
      }
    />
  )
}
