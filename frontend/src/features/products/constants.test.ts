import { describe, expect, it } from 'vitest'
import {
  PRODUCT_SORT_FIELDS,
  isProductSortField,
} from './constants'

describe('product sort fields', () => {
  it('FR-PROD-01: solo acepta los campos que el backend permite ordenar', () => {
    expect(PRODUCT_SORT_FIELDS).toEqual([
      'name',
      'base_price',
      'created_at',
      'min_stock_threshold',
      'stock',
    ])

    for (const field of PRODUCT_SORT_FIELDS) {
      expect(isProductSortField(field)).toBe(true)
    }

    for (const unsupported of ['category', 'is_active', 'unit_of_measure']) {
      expect(isProductSortField(unsupported)).toBe(false)
    }
  })
})
