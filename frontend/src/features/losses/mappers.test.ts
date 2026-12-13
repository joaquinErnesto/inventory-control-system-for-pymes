import { describe, expect, it } from 'vitest'
import { formatUnits } from '../../shared/lib/counts'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import type { ApiListResponse, PaginationMeta } from '../../shared/types/api'
import {
  lossReasonLabel,
  mapLossBatches,
  mapLosses,
  mapLossProducts,
  mapLossSummary,
} from './mappers'
import type {
  LossBatchDto,
  LossCatalogNames,
  LossLogDto,
  LossProductDto,
} from './types'

function pagination(totalItems: number): PaginationMeta {
  return {
    page: 1,
    page_size: 20,
    total_items: totalItems,
    total_pages: totalItems > 0 ? 1 : 0,
    has_next: false,
    has_previous: false,
  }
}

function listResponse<T>(data: T[]): ApiListResponse<T> {
  return { success: true, data, pagination: pagination(data.length) }
}

function loss(overrides: Partial<LossLogDto> = {}): LossLogDto {
  return {
    id: 3,
    batch_id: 31,
    user_id: 1,
    quantity_lost: 5,
    reason: 'Expired',
    notes: 'Producto vencido en estante',
    logged_at: '2026-12-11T09:30:00',
    ...overrides,
  }
}

const names: LossCatalogNames = {
  productNames: new Map([[11, 'Leche entera 1L']]),
  batchNumbers: new Map([[31, 'B-LEC-001']]),
  batchProducts: new Map([[31, 11]]),
  userNames: new Map([[1, 'admin_test']]),
}

describe('mapLosses', () => {
  it('FR-LOSS-06: resuelve producto, lote y usuario con los catálogos', () => {
    const page = mapLosses(listResponse([loss()]), names)

    expect(page.items).toEqual([
      {
        id: 3,
        loggedAt: formatDateTime('2026-12-11T09:30:00'),
        productName: 'Leche entera 1L',
        batchLabel: 'B-LEC-001',
        quantity: 5,
        quantityLabel: formatUnits(5),
        reasonValue: 'Expired',
        reason: 'Vencido',
        userName: 'admin_test',
        notes: 'Producto vencido en estante',
      },
    ])
  })

  it('FR-LOSS-06: deja los nombres ausentes en null y no inventa texto', () => {
    const page = mapLosses(listResponse([loss({ batch_id: 999, user_id: 42 })]), {
      productNames: new Map(),
      batchNumbers: new Map(),
      batchProducts: new Map(),
      userNames: new Map(),
    })

    expect(page.items[0].productName).toBeNull()
    expect(page.items[0].batchLabel).toBeNull()
    expect(page.items[0].userName).toBeNull()
  })

  it('FR-LOSS-03: traduce el motivo al español', () => {
    const page = mapLosses(
      listResponse([
        loss({ reason: 'Damaged' }),
        loss({ id: 4, reason: 'Theft' }),
        loss({ id: 5, reason: 'Other' }),
      ]),
      names,
    )

    expect(page.items.map((row) => row.reason)).toEqual([
      'Dañado',
      'Robo',
      'Otro',
    ])
  })
})

describe('lossReasonLabel', () => {
  it('FR-LOSS-03: muestra — ante un valor desconocido', () => {
    expect(lossReasonLabel('Expired')).toBe('Vencido')
    expect(lossReasonLabel('Unknown')).toBe('—')
  })
})

describe('mapLossSummary', () => {
  it('FR-LOSS-05: resume la página y los cuatro motivos sin inventar datos', () => {
    const rows = mapLosses(
      listResponse([
        loss({ id: 1, reason: 'Expired', quantity_lost: 5 }),
        loss({ id: 2, reason: 'Expired', quantity_lost: 2 }),
        loss({ id: 3, reason: 'Theft', quantity_lost: 1 }),
      ]),
      names,
    ).items

    const summary = mapLossSummary(rows, 42)

    expect(summary.totalRecords).toBe(42)
    expect(summary.pageRecords).toBe(3)
    expect(summary.pageUnits).toBe(8)
    expect(summary.reasonCounts).toEqual([
      { reason: 'Expired', label: 'Vencido', count: 2 },
      { reason: 'Damaged', label: 'Dañado', count: 0 },
      { reason: 'Theft', label: 'Robo', count: 1 },
      { reason: 'Other', label: 'Otro', count: 0 },
    ])
  })

  it('FR-LOSS-05: una página vacía resume ceros y conserva el total real', () => {
    const summary = mapLossSummary([], 0)

    expect(summary.pageRecords).toBe(0)
    expect(summary.pageUnits).toBe(0)
    expect(summary.reasonCounts.every((entry) => entry.count === 0)).toBe(true)
  })
})

function product(overrides: Partial<LossProductDto> = {}): LossProductDto {
  return {
    id: 11,
    name: 'Leche entera 1L',
    sku_or_barcode: 'SKU-LEC-01',
    unit_of_measure: 'Units',
    ...overrides,
  }
}

function batch(overrides: Partial<LossBatchDto> = {}): LossBatchDto {
  return {
    id: 31,
    product_id: 11,
    batch_number: 'B-LEC-001',
    current_quantity: 5,
    expiration_date: '2026-12-18',
    ...overrides,
  }
}

describe('mapLossProducts', () => {
  it('FR-LOSS-02: proyecta nombre, SKU y unidad del producto', () => {
    expect(mapLossProducts(listResponse([product()]))).toEqual([
      { id: 11, name: 'Leche entera 1L', detail: 'SKU-LEC-01 · Unidades' },
    ])
  })

  it('FR-LOSS-02: usa — cuando el producto no tiene SKU', () => {
    const options = mapLossProducts(
      listResponse([product({ sku_or_barcode: null })]),
    )

    expect(options[0].detail).toBe('Unidades')
  })
})

describe('mapLossBatches', () => {
  it('FR-LOSS-04: expone el stock real del lote y su vencimiento', () => {
    expect(mapLossBatches(listResponse([batch()]))).toEqual([
      {
        id: 31,
        batchNumber: 'B-LEC-001',
        expiresAt: formatDate('2026-12-18'),
        availableQuantity: 5,
      },
    ])
  })

  it('FR-LOSS-04: acepta lotes sin número y sin vencimiento', () => {
    const options = mapLossBatches(
      listResponse([batch({ batch_number: null, expiration_date: null })]),
    )

    expect(options[0].batchNumber).toBeNull()
    expect(options[0].expiresAt).toBe('—')
  })
})
