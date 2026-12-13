import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/errors'
import { mapApiErrorToForm } from './formErrors'

type FormValues = {
  username: string
  password: string
}

function fakeForm() {
  return {
    setError: vi.fn(),
    setFocus: vi.fn(),
  }
}

describe('mapApiErrorToForm', () => {
  it('FR-DATA-05: pinta cada campo del 422 en el formulario', () => {
    const form = fakeForm()
    const error = new ApiError('http', 422, 'Validation error.', {
      username: 'El usuario es obligatorio',
      password: 'La contraseña es obligatoria',
    })

    mapApiErrorToForm<FormValues>(error, form, ['username', 'password'])

    expect(form.setError).toHaveBeenCalledWith('username', {
      type: 'server',
      message: 'El usuario es obligatorio',
    })
    expect(form.setError).toHaveBeenCalledWith('password', {
      type: 'server',
      message: 'La contraseña es obligatoria',
    })
  })

  it('FR-DATA-05: enfoca el primer campo inválido según el orden del formulario', () => {
    const form = fakeForm()
    const error = new ApiError('http', 422, 'Validation error.', {
      password: 'La contraseña es obligatoria',
      username: 'El usuario es obligatorio',
    })

    const focused = mapApiErrorToForm<FormValues>(error, form, ['username', 'password'])

    expect(focused).toBe('username')
    expect(form.setFocus).toHaveBeenCalledWith('username')
  })

  it('FR-DATA-05: sin errores de campo no toca el formulario', () => {
    const form = fakeForm()
    const error = new ApiError('http', 500, 'Internal server error.')

    const focused = mapApiErrorToForm<FormValues>(error, form)

    expect(focused).toBeNull()
    expect(form.setError).not.toHaveBeenCalled()
    expect(form.setFocus).not.toHaveBeenCalled()
  })
})
