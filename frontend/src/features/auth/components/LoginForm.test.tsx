import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LoginForm } from './LoginForm'

describe('LoginForm', () => {
  it('FR-AUTH-01: entrega al formulario las credenciales escritas por el usuario', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => {})

    render(<LoginForm onSubmit={onSubmit} isPending={false} />)

    await user.type(screen.getByLabelText('Usuario'), 'admin_user2')
    await user.type(screen.getByLabelText('Contraseña'), 'admin1234')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(onSubmit).toHaveBeenCalledWith({
      username: 'admin_user2',
      password: 'admin1234',
    })
  })

  it('muestra los errores de campo obligatorio y enfoca el primero', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => {})

    render(<LoginForm onSubmit={onSubmit} isPending={false} />)

    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Ingresa tu usuario')).toBeInTheDocument()
    expect(screen.getByText('Ingresa tu contraseña')).toBeInTheDocument()
    expect(screen.getByLabelText('Usuario')).toHaveFocus()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('permite mostrar y ocultar la contraseña', async () => {
    const user = userEvent.setup()

    render(<LoginForm onSubmit={vi.fn(async () => {})} isPending={false} />)

    const passwordInput = screen.getByLabelText('Contraseña')
    expect(passwordInput).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))

    expect(passwordInput).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar contraseña' })).toBeInTheDocument()
  })

  it('FR-AUTH-02: deshabilita el botón mientras envía', () => {
    render(<LoginForm onSubmit={vi.fn(async () => {})} isPending />)

    const button = screen.getByRole('button', { name: 'Entrando…' })

    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })

  it('FR-AUTH-02: muestra el mensaje de error del intento de login', () => {
    render(
      <LoginForm
        onSubmit={vi.fn(async () => {})}
        isPending={false}
        errorMessage="Usuario o contraseña incorrectos."
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Usuario o contraseña incorrectos.')
  })

  it('FR-AUTH-06: no ofrece recordarme, recuperación de contraseña ni login social', () => {
    render(<LoginForm onSubmit={vi.fn(async () => {})} isPending={false} />)

    expect(screen.queryByLabelText(/recordarme/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/olvidé mi contraseña/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/google|microsoft|facebook/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('FR-DATA-05: un 422 del backend marca los campos y enfoca el primero', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn(async () => {
      throw {
        isAxiosError: true,
        response: {
          status: 422,
          data: {
            success: false,
            message: 'Validation error.',
            errors: [
              { field: 'body -> password', message: 'La contraseña es obligatoria' },
              { field: 'body -> username', message: 'El usuario es obligatorio' },
            ],
          },
        },
      }
    })

    render(<LoginForm onSubmit={onSubmit} isPending={false} />)

    await user.type(screen.getByLabelText('Usuario'), 'admin_user2')
    await user.type(screen.getByLabelText('Contraseña'), 'admin1234')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('El usuario es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
    expect(screen.getByLabelText('Usuario')).toHaveFocus()
  })
})
