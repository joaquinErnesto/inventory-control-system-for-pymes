import { describe, expect, it } from 'vitest'
import type { CategoryFormValues } from '../types'
import { categorySchema } from './categorySchema'

const valid: CategoryFormValues = {
  name: 'Despensa',
  description: 'Arroz, aceite y conservas.',
}

function parse(overrides: Record<string, unknown> = {}) {
  return categorySchema.safeParse({ ...valid, ...overrides })
}

function messageFor(field: string, overrides: Record<string, unknown> = {}) {
  const result = parse(overrides)

  if (result.success) {
    return undefined
  }

  return result.error.issues.find((issue) => issue.path[0] === field)?.message
}

describe('categorySchema', () => {
  it('FR-CAT-01: acepta los valores válidos y recorta espacios', () => {
    const result = parse({ name: '  Bebidas  ', description: '  Refrescos  ' })

    expect(result.success).toBe(true)

    if (result.success) {
      expect(result.data).toEqual({
        name: 'Bebidas',
        description: 'Refrescos',
      })
    }
  })

  it('FR-CAT-01: exige un nombre entre 3 y 100 caracteres', () => {
    expect(messageFor('name', { name: 'ab' })).toBe(
      'El nombre debe tener al menos 3 caracteres.',
    )
    expect(messageFor('name', { name: 'a'.repeat(101) })).toBe(
      'El nombre no puede superar los 100 caracteres.',
    )
    expect(parse({ name: 'a'.repeat(100) }).success).toBe(true)
  })

  it('FR-CAT-01: permite una descripción vacía', () => {
    const result = parse({ description: '' })

    expect(result.success).toBe(true)

    if (result.success) {
      expect(result.data.description).toBe('')
    }
  })
})
