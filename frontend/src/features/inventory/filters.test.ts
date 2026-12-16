import { describe, expect, it } from 'vitest'
import {
  EMPTY_BATCH_FILTERS,
  buildBatchListParams,
  hasActiveBatchFilters,
} from './filters'

describe('batch filters', () => {
  it('FR-INV-02: sin filtros solo envía paginación y orden', () => {
    expect(
      buildBatchListParams(EMPTY_BATCH_FILTERS, 2, 'expiration_date', 'asc'),
    ).toEqual({
      skip: 20,
      limit: 20,
      sort: 'expiration_date',
      order: 'asc',
    })
  })

  it('FR-INV-02: traduce proveedor, stock y vencimiento a parámetros del servidor', () => {
    expect(
      buildBatchListParams(
        { supplierId: '4', hasStock: true, expiresBefore: '2027-01-31' },
        1,
        'received_date',
        'desc',
      ),
    ).toEqual({
      skip: 0,
      limit: 20,
      sort: 'received_date',
      order: 'desc',
      supplier_id: 4,
      has_stock: true,
      expires_before: '2027-01-31',
    })
  })

  it('FR-INV-02: ignora un proveedor inválido en lugar de enviar basura', () => {
    expect(
      buildBatchListParams(
        { supplierId: 'abc', hasStock: false, expiresBefore: '' },
        1,
        'received_date',
        'desc',
      ),
    ).toEqual({
      skip: 0,
      limit: 20,
      sort: 'received_date',
      order: 'desc',
    })
  })

  it('FR-INV-02: detecta cuándo hay algún filtro activo', () => {
    expect(hasActiveBatchFilters(EMPTY_BATCH_FILTERS)).toBe(false)
    expect(
      hasActiveBatchFilters({
        supplierId: '',
        hasStock: false,
        expiresBefore: '2027-01-31',
      }),
    ).toBe(true)
  })
})
