import { describe, expect, it } from 'vitest'
import { ApiError } from '../../shared/api/errors'
import { profileRequestErrorMessage } from './errors'

describe('profileRequestErrorMessage', () => {
  it('FR-PROF-02: traduce la contraseña actual incorrecta', () => {
    const error = new ApiError('http', 400, 'Current password is incorrect.')

    expect(profileRequestErrorMessage(error)).toBe(
      'La contraseña actual no es correcta.',
    )
  })

  it('FR-PROF-02: traduce la nueva contraseña igual a la actual', () => {
    const error = new ApiError(
      'http',
      400,
      'New password must be different from the current password.',
    )

    expect(profileRequestErrorMessage(error)).toBe(
      'La nueva contraseña debe ser distinta de la actual.',
    )
  })

  it('FR-PROF-02: conserva el mensaje genérico para un 400 desconocido', () => {
    const error = new ApiError('http', 400, 'Unexpected backend message.')

    expect(profileRequestErrorMessage(error)).toBe(
      'No se pudo completar la solicitud. Inténtalo de nuevo.',
    )
  })
})
