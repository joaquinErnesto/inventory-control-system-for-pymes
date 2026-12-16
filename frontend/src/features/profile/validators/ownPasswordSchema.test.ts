import { describe, expect, it } from 'vitest'
import { ownPasswordSchema } from './ownPasswordSchema'

const VALID = {
  current_password: 'employee123',
  new_password: 'newemployee456',
  confirm: 'newemployee456',
}

describe('ownPasswordSchema', () => {
  it('FR-PROF-02: acepta una contraseña actual y una nueva válida', () => {
    expect(ownPasswordSchema.safeParse(VALID).success).toBe(true)
  })

  it('FR-PROF-02: exige la contraseña actual', () => {
    const result = ownPasswordSchema.safeParse({
      ...VALID,
      current_password: '',
    })

    expect(result.success).toBe(false)
  })

  it('FR-PROF-02: exige al menos 8 caracteres en la nueva contraseña', () => {
    const result = ownPasswordSchema.safeParse({
      ...VALID,
      new_password: '1234567',
      confirm: '1234567',
    })

    expect(result.success).toBe(false)
  })

  it('FR-PROF-02: exige que la confirmación coincida', () => {
    const result = ownPasswordSchema.safeParse({
      ...VALID,
      confirm: 'different456',
    })

    expect(result.success).toBe(false)
  })

  it('FR-PROF-02: rechaza una nueva contraseña igual a la actual', () => {
    const result = ownPasswordSchema.safeParse({
      current_password: 'employee123',
      new_password: 'employee123',
      confirm: 'employee123',
    })

    expect(result.success).toBe(false)
  })
})
