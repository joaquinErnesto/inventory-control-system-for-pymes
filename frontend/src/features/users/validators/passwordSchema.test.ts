import { describe, expect, it } from 'vitest'
import { passwordSchema } from './passwordSchema'

function errorFor(values: Record<string, string>, field: string) {
  const result = passwordSchema.safeParse(values)

  if (result.success) {
    return null
  }

  return (
    result.error.issues.find((issue) => issue.path[0] === field)?.message ?? null
  )
}

describe('passwordSchema', () => {
  it('FR-USR-03: acepta una contraseña confirmada de 8 o más caracteres', () => {
    expect(
      passwordSchema.safeParse({
        password: 'secreto123',
        confirm: 'secreto123',
      }).success,
    ).toBe(true)
  })

  it('FR-USR-03: exige al menos 8 caracteres', () => {
    expect(
      errorFor({ password: 'corta', confirm: 'corta' }, 'password'),
    ).toBe('La contraseña debe tener al menos 8 caracteres.')
  })

  it('FR-USR-03: exige la confirmación', () => {
    expect(
      errorFor({ password: 'secreto123', confirm: '' }, 'confirm'),
    ).toBe('Repite la contraseña.')
  })

  it('FR-USR-03: rechaza contraseñas que no coinciden', () => {
    expect(
      errorFor({ password: 'secreto123', confirm: 'secreto124' }, 'confirm'),
    ).toBe('Las contraseñas no coinciden.')
  })
})
