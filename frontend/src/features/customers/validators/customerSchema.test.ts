import { describe, expect, it } from 'vitest'
import type { CustomerFormValues } from '../types'
import { customerSchema } from './customerSchema'

const valid: CustomerFormValues = {
  name: 'Juan Pérez',
  identification_number: '90010100123',
  phone: '+53 555-2001',
  email: 'juan.perez@example.com',
  address: 'Baracoa, Guantánamo',
}

function parse(overrides: Record<string, unknown> = {}) {
  return customerSchema.safeParse({ ...valid, ...overrides })
}

function messageFor(field: string, overrides: Record<string, unknown> = {}) {
  const result = parse(overrides)

  if (result.success) {
    return undefined
  }

  return result.error.issues.find((issue) => issue.path[0] === field)?.message
}

describe('customerSchema', () => {
  it('FR-CUST-01: acepta los valores válidos y recorta espacios', () => {
    const result = parse({
      name: '  Juan Pérez  ',
      identification_number: '  90010100123  ',
      phone: '  +53 555-2001  ',
      email: '  juan.perez@example.com  ',
      address: '  Baracoa, Guantánamo  ',
    })

    expect(result.success).toBe(true)

    if (result.success) {
      expect(result.data).toEqual(valid)
    }
  })

  it('FR-CUST-01: exige un nombre entre 3 y 150 caracteres', () => {
    expect(messageFor('name', { name: 'ab' })).toBe(
      'El nombre debe tener al menos 3 caracteres.',
    )
    expect(messageFor('name', { name: 'a'.repeat(151) })).toBe(
      'El nombre no puede superar los 150 caracteres.',
    )
    expect(parse({ name: 'a'.repeat(150) }).success).toBe(true)
  })

  it('FR-CUST-01: los campos opcionales admiten vacío', () => {
    expect(
      parse({
        identification_number: '',
        phone: '',
        email: '',
        address: '',
      }).success,
    ).toBe(true)
  })

  it('FR-CUST-01: la identificación admite hasta 50 caracteres', () => {
    expect(
      messageFor('identification_number', { identification_number: '1'.repeat(51) }),
    ).toBe('La identificación no puede superar los 50 caracteres.')
    expect(parse({ identification_number: '1'.repeat(50) }).success).toBe(true)
  })

  it('FR-CUST-01: el teléfono admite hasta 50 caracteres', () => {
    expect(messageFor('phone', { phone: '1'.repeat(51) })).toBe(
      'El teléfono no puede superar los 50 caracteres.',
    )
    expect(parse({ phone: '1'.repeat(50) }).success).toBe(true)
  })

  it('FR-CUST-01: el correo es opcional, con formato válido y hasta 100 caracteres', () => {
    expect(parse({ email: '' }).success).toBe(true)
    expect(messageFor('email', { email: 'sin-arroba' })).toBe(
      'Ingresa un correo electrónico válido.',
    )
    expect(messageFor('email', { email: 'a@b' })).toBe(
      'Ingresa un correo electrónico válido.',
    )
    expect(
      messageFor('email', { email: `${'a'.repeat(96)}@b.co` }),
    ).toBe('El correo no puede superar los 100 caracteres.')
    expect(parse({ email: 'juan.perez@example.com' }).success).toBe(true)
  })
})
