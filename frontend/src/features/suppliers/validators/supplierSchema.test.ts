import { describe, expect, it } from 'vitest'
import type { SupplierFormValues } from '../types'
import { supplierSchema } from './supplierSchema'

const valid: SupplierFormValues = {
  name: 'Distribuidora Oriente',
  contact_person: 'Marta Sánchez',
  phone: '+53 21 64 2210',
  email: 'ventas@oriente.cu',
  address: 'Calle Martí #104, Guantánamo',
  is_active: true,
}

function parse(overrides: Record<string, unknown> = {}) {
  return supplierSchema.safeParse({ ...valid, ...overrides })
}

function messageFor(field: string, overrides: Record<string, unknown> = {}) {
  const result = parse(overrides)

  if (result.success) {
    return undefined
  }

  return result.error.issues.find((issue) => issue.path[0] === field)?.message
}

describe('supplierSchema', () => {
  it('FR-SUP-02: acepta los valores válidos y recorta espacios', () => {
    const result = parse({
      name: '  Distribuidora Oriente  ',
      contact_person: '  Marta Sánchez  ',
      phone: '  +53 21 64 2210  ',
      email: '  ventas@oriente.cu  ',
      address: '  Calle Martí #104  ',
    })

    expect(result.success).toBe(true)

    if (result.success) {
      expect(result.data).toEqual({
        name: 'Distribuidora Oriente',
        contact_person: 'Marta Sánchez',
        phone: '+53 21 64 2210',
        email: 'ventas@oriente.cu',
        address: 'Calle Martí #104',
        is_active: true,
      })
    }
  })

  it('FR-SUP-02: exige un nombre entre 3 y 150 caracteres', () => {
    expect(messageFor('name', { name: 'ab' })).toBe(
      'El nombre debe tener al menos 3 caracteres.',
    )
    expect(messageFor('name', { name: 'a'.repeat(151) })).toBe(
      'El nombre no puede superar los 150 caracteres.',
    )
    expect(parse({ name: 'a'.repeat(150) }).success).toBe(true)
  })

  it('FR-SUP-02: el contacto es opcional, pero entre 3 y 100 si viene', () => {
    expect(parse({ contact_person: '' }).success).toBe(true)
    expect(messageFor('contact_person', { contact_person: 'ab' })).toBe(
      'El contacto debe tener al menos 3 caracteres.',
    )
    expect(messageFor('contact_person', { contact_person: 'a'.repeat(101) })).toBe(
      'El contacto no puede superar los 100 caracteres.',
    )
    expect(parse({ contact_person: 'a'.repeat(100) }).success).toBe(true)
  })

  it('FR-SUP-02: el teléfono admite hasta 50 caracteres', () => {
    expect(parse({ phone: '' }).success).toBe(true)
    expect(messageFor('phone', { phone: '1'.repeat(51) })).toBe(
      'El teléfono no puede superar los 50 caracteres.',
    )
    expect(parse({ phone: '1'.repeat(50) }).success).toBe(true)
  })

  it('FR-SUP-02: el correo es opcional y debe tener formato válido', () => {
    expect(parse({ email: '' }).success).toBe(true)
    expect(messageFor('email', { email: 'sin-arroba' })).toBe(
      'Ingresa un correo electrónico válido.',
    )
    expect(messageFor('email', { email: 'a@b' })).toBe(
      'Ingresa un correo electrónico válido.',
    )
    expect(parse({ email: 'ventas@oriente.cu' }).success).toBe(true)
  })

  it('FR-SUP-02: exige el estado activo como booleano', () => {
    expect(parse({ is_active: false }).success).toBe(true)
    expect(parse({ is_active: 'si' }).success).toBe(false)
  })
})
