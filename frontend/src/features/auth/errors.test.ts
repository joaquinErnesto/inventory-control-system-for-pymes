import { describe, expect, it } from 'vitest'
import { InvalidCredentialsError, mapLoginError } from './errors'

function unauthorizedFromHydration() {
  return {
    isAxiosError: true,
    response: {
      status: 401,
      data: { success: false, message: 'Invalid authentication token.' },
    },
  }
}

describe('mapLoginError', () => {
  it('FR-AUTH-02: usa el mismo mensaje para credenciales inválidas sin revelar cuál falla', () => {
    expect(mapLoginError(new InvalidCredentialsError())).toBe(
      'Usuario o contraseña incorrectos.',
    )
  })

  it('FR-AUTH-02: no confunde un 401 de hidratación con credenciales inválidas', () => {
    expect(mapLoginError(unauthorizedFromHydration())).toBe(
      'No se pudo iniciar sesión. Inténtalo de nuevo.',
    )
  })

  it('FR-AUTH-02: informa cuando no hay conexión con el servidor', () => {
    expect(mapLoginError({ isAxiosError: true })).toBe(
      'Sin conexión con el servidor. Inténtalo de nuevo.',
    )
  })

  it('FR-AUTH-02: usa un mensaje genérico para fallos inesperados', () => {
    expect(mapLoginError(new Error('boom'))).toBe(
      'No se pudo iniciar sesión. Inténtalo de nuevo.',
    )
  })

  it('FR-DATA-05: no duplica el mensaje general cuando el 422 marca campos', () => {
    const error = {
      isAxiosError: true,
      response: {
        status: 422,
        data: {
          success: false,
          message: 'Validation error.',
          errors: [{ field: 'body -> username', message: 'El usuario es obligatorio' }],
        },
      },
    }

    expect(mapLoginError(error)).toBeNull()
  })
})
