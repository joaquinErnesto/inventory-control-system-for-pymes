import { describe, expect, it } from 'vitest'
import { errorMessages } from '../../shared/api/errors'
import {
  isDuplicateUsernameError,
  userRequestErrorMessage,
} from './errors'

function axiosErrorWithResponse(status: number, data: unknown) {
  return {
    isAxiosError: true,
    response: { status, data },
  }
}

describe('isDuplicateUsernameError', () => {
  it('FR-USR-02: detecta el duplicado en creación y edición', () => {
    expect(
      isDuplicateUsernameError(
        axiosErrorWithResponse(400, {
          message: 'Username is already taken.',
        }),
      ),
    ).toBe(true)

    expect(
      isDuplicateUsernameError(
        axiosErrorWithResponse(400, {
          message: 'Username already exists.',
        }),
      ),
    ).toBe(true)
  })

  it('FR-USR-02: no confunde otros errores con un duplicado', () => {
    expect(
      isDuplicateUsernameError(
        axiosErrorWithResponse(404, { message: 'User not found.' }),
      ),
    ).toBe(false)

    expect(
      isDuplicateUsernameError(axiosErrorWithResponse(500, null)),
    ).toBe(false)
  })
})

describe('userRequestErrorMessage', () => {
  it('FR-USR-02: traduce el usuario duplicado', () => {
    expect(
      userRequestErrorMessage(
        axiosErrorWithResponse(400, {
          message: 'Username is already taken.',
        }),
      ),
    ).toBe('Ese nombre de usuario ya está en uso.')
  })

  it('FR-USR-03: traduce el usuario inexistente', () => {
    expect(
      userRequestErrorMessage(
        axiosErrorWithResponse(404, { message: 'User not found.' }),
      ),
    ).toBe('El usuario ya no existe.')
  })

  it('FR-USR-02: conserva los mensajes genéricos', () => {
    expect(userRequestErrorMessage(axiosErrorWithResponse(500, null))).toBe(
      errorMessages.server,
    )
    expect(
      userRequestErrorMessage({ isAxiosError: true, response: undefined }),
    ).toBe(errorMessages.network)
  })
})
