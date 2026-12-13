import { zodResolver } from '@hookform/resolvers/zod'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { normalizeApiError } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { TextField } from '../../../shared/components/form/TextField'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import { mapApiErrorToForm } from '../../../shared/lib/formErrors'
import { loginSchema, type LoginFormValues } from '../validators/loginSchema'

type LoginFormProps = {
  onSubmit: (values: LoginFormValues) => Promise<void>
  isPending: boolean
  errorMessage?: string | null
  notice?: ReactNode
}

const FIELD_ORDER = ['username', 'password'] as const

export function LoginForm({ onSubmit, isPending, errorMessage, notice }: LoginFormProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  })

  const submit = handleSubmit(
    async (values) => {
      try {
        await onSubmit(values)
      } catch (error) {
        mapApiErrorToForm(normalizeApiError(error), { setError, setFocus }, FIELD_ORDER)
      }
    },
    (formErrors) => {
      const firstInvalidField = FIELD_ORDER.find((field) => formErrors[field])

      if (firstInvalidField) {
        setFocus(firstInvalidField)
      }
    },
  )

  return (
    <div>
      {notice ? <div className="mb-6">{notice}</div> : null}

      <header className="mb-8">
        <h1 className="text-[28px] font-bold leading-tight text-ink">Iniciar sesión</h1>
        <p className="mt-2 text-sm text-muted">Usa tu usuario y contraseña para entrar.</p>
      </header>

      <form className="space-y-5" noValidate onSubmit={submit}>
        <TextField
          label="Usuario"
          autoComplete="username"
          placeholder="Tu usuario"
          error={errors.username?.message}
          trailing={<Icon name="person" className="text-muted" />}
          {...register('username')}
        />

        <TextField
          label="Contraseña"
          type={isPasswordVisible ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="••••••••"
          className="font-mono"
          error={errors.password?.message}
          trailing={
            <button
              type="button"
              aria-label={isPasswordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              aria-pressed={isPasswordVisible}
              className="-mr-1 flex items-center rounded p-1 text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
              onClick={() => setIsPasswordVisible((visible) => !visible)}
            >
              <Icon name={isPasswordVisible ? 'visibility_off' : 'visibility'} />
            </button>
          }
          {...register('password')}
        />

        {errorMessage ? <Alert>{errorMessage}</Alert> : null}

        <div className="pt-2">
          <Button type="submit" fullWidth disabled={isPending} aria-busy={isPending}>
            <span>{isPending ? 'Entrando…' : 'Entrar'}</span>
            <Icon name="arrow_forward" />
          </Button>
        </div>

        <p className="flex items-center justify-center gap-1.5 pt-1 text-xs text-muted">
          <Icon name="lock" className="text-base" />
          <span>La sesión dura 30 minutos.</span>
        </p>
      </form>
    </div>
  )
}
