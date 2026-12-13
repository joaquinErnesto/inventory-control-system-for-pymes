import { describe, expect, it } from 'vitest'
import type { ProductFormValues } from '../types'
import { productSchema } from './productSchema'

const valid: ProductFormValues = {
  name: 'Producto alpha',
  category_id: '3',
  description: 'Descripción',
  sku_or_barcode: 'SKU-A',
  unit_of_measure: 'Kilograms',
  base_price: '45.90',
  min_stock_threshold: '4',
  is_active: true,
}

function parse(overrides: Record<string, unknown> = {}) {
  return productSchema.safeParse({ ...valid, ...overrides })
}

function messageFor(field: string, overrides: Record<string, unknown> = {}) {
  const result = parse(overrides)

  if (result.success) {
    return undefined
  }

  return result.error.issues.find((issue) => issue.path[0] === field)?.message
}

describe('productSchema', () => {
  it('FR-PROD-05: acepta los valores válidos y normaliza el precio', () => {
    const result = parse({ base_price: '12,5' })

    expect(result.success).toBe(true)

    if (result.success) {
      expect(result.data.base_price).toBe('12.5')
      expect(result.data.category_id).toBe('3')
      expect(result.data.min_stock_threshold).toBe('4')
    }
  })

  it('FR-PROD-05: valida el nombre entre 3 y 150 caracteres', () => {
    expect(messageFor('name', { name: 'ab' })).toBe(
      'El nombre debe tener al menos 3 caracteres.',
    )
    expect(messageFor('name', { name: 'a'.repeat(151) })).toBe(
      'El nombre no puede superar los 150 caracteres.',
    )
  })

  it('FR-PROD-05: exige una categoría con id mayor que 0', () => {
    expect(messageFor('category_id', { category_id: '' })).toBe(
      'Selecciona una categoría.',
    )
    expect(messageFor('category_id', { category_id: '0' })).toBe(
      'Selecciona una categoría.',
    )
    expect(messageFor('category_id', { category_id: 'abc' })).toBe(
      'Selecciona una categoría.',
    )
  })

  it('FR-PROD-05: solo acepta unidades del enum del backend', () => {
    expect(messageFor('unit_of_measure', { unit_of_measure: 'Pounds' })).toBe(
      'Selecciona una unidad de medida.',
    )

    for (const unit of ['Units', 'Kilograms', 'Liters', 'Boxes', 'Pack']) {
      expect(parse({ unit_of_measure: unit }).success).toBe(true)
    }
  })

  it('FR-PROD-05: exige un precio mayor que 0 con hasta 2 decimales', () => {
    expect(messageFor('base_price', { base_price: '0' })).toBe(
      'El precio debe ser mayor que 0.',
    )
    expect(messageFor('base_price', { base_price: '1.234' })).toBe(
      'Usa un número con hasta 2 decimales.',
    )
    expect(messageFor('base_price', { base_price: '-1' })).toBe(
      'Usa un número con hasta 2 decimales.',
    )
    expect(messageFor('base_price', { base_price: '' })).toBe(
      'Ingresa el precio base.',
    )
  })

  it('FR-PROD-05: exige un mínimo entero mayor o igual a 0', () => {
    expect(messageFor('min_stock_threshold', { min_stock_threshold: '-1' })).toBe(
      'El mínimo debe ser un número entero mayor o igual a 0.',
    )
    expect(messageFor('min_stock_threshold', { min_stock_threshold: '1.5' })).toBe(
      'El mínimo debe ser un número entero mayor o igual a 0.',
    )
    expect(messageFor('min_stock_threshold', { min_stock_threshold: '' })).toBe(
      'Ingresa el mínimo de existencias.',
    )
  })

  it('FR-PROD-05: limita el SKU a 50 caracteres', () => {
    expect(
      messageFor('sku_or_barcode', { sku_or_barcode: 'a'.repeat(51) }),
    ).toBe('El SKU no puede superar los 50 caracteres.')
  })
})
