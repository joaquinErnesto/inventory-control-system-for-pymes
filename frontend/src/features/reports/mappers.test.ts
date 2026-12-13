import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import {
  mapExpiringBatches,
  mapLowStock,
  mapSalesPerformance,
} from './mappers'
import type {
  ExpiringBatchDto,
  LowStockItemDto,
  SalesPerformanceDto,
  SalesRecordDto,
} from './types'

function lowStockItem(
  overrides: Partial<LowStockItemDto> = {},
): LowStockItemDto {
  return {
    product_id: 11,
    product_name: 'Leche entera 1L',
    current_stock: 2,
    min_threshold: 5,
    status: 'REORDER_NOW',
    ...overrides,
  }
}

describe('mapLowStock', () => {
  it('FR-REP-02: calcula el faltante con decimal.js', () => {
    const rows = mapLowStock([lowStockItem()])

    expect(rows[0]).toEqual({
      productId: 11,
      productName: 'Leche entera 1L',
      currentStock: 2,
      minThreshold: 5,
      shortage: '3',
      status: 'reorder',
      statusLabel: 'Reponer ya',
    })
  })

  it('FR-REP-02: un producto en el mínimo tiene faltante 0', () => {
    const rows = mapLowStock([
      lowStockItem({ current_stock: 5, status: 'AT_THRESHOLD' }),
    ])

    expect(rows[0].shortage).toBe('0')
    expect(rows[0].status).toBe('at_threshold')
    expect(rows[0].statusLabel).toBe('En el mínimo')
  })

  it('FR-REP-02: nunca muestra un faltante negativo', () => {
    const rows = mapLowStock([lowStockItem({ current_stock: 8 })])

    expect(rows[0].shortage).toBe('0')
  })
})

function expiring(
  overrides: Partial<ExpiringBatchDto> = {},
): ExpiringBatchDto {
  return {
    product_name: 'Leche entera 1L',
    batch_number: 'B-LEC-001',
    current_quantity: 4,
    expiration_date: '2026-12-14',
    days_remaining: 3,
    ...overrides,
  }
}

describe('mapExpiringBatches', () => {
  it('FR-REP-03: proyecta lote, cantidad, vencimiento y días restantes', () => {
    const rows = mapExpiringBatches([expiring()])

    expect(rows[0]).toMatchObject({
      productName: 'Leche entera 1L',
      batchLabel: 'B-LEC-001',
      quantity: 4,
      expiresAt: formatDate('2026-12-14'),
      daysRemaining: 3,
      daysLabel: '3 días restantes',
      urgency: 'critical',
    })
  })

  it('FR-REP-03: marca vencimiento hoy y un día con su texto correcto', () => {
    const [today, tomorrow, later] = mapExpiringBatches([
      expiring({ days_remaining: 0 }),
      expiring({ days_remaining: 1 }),
      expiring({ days_remaining: 20 }),
    ])

    expect(today.daysLabel).toBe('Vence hoy')
    expect(today.urgency).toBe('expired')
    expect(tomorrow.daysLabel).toBe('1 día restante')
    expect(tomorrow.urgency).toBe('critical')
    expect(later.daysLabel).toBe('20 días restantes')
    expect(later.urgency).toBe('soon')
  })

  it('FR-REP-03: usa — cuando el lote no tiene número', () => {
    const rows = mapExpiringBatches([expiring({ batch_number: null })])

    expect(rows[0].batchLabel).toBe('—')
  })
})

function record(overrides: Partial<SalesRecordDto> = {}): SalesRecordDto {
  return {
    id: 45,
    customer_id: null,
    user_id: 1,
    payment_method: 'Cash',
    payment_status: 'Paid',
    total_amount: '500.00',
    sold_at: '2026-12-11T10:00:00',
    ...overrides,
  }
}

function performance(
  overrides: Partial<SalesPerformanceDto> = {},
): SalesPerformanceDto {
  return {
    start_date: '2026-12-01T00:00:00',
    end_date: '2026-12-11T23:59:59',
    customer_id: null,
    total_sales_count: 3,
    total_revenue: '620.19',
    average_sale: '206.73',
    sales_records: [
      record(),
      record({ id: 46, sold_at: '2026-12-11T18:00:00' }),
      record({
        id: 47,
        total_amount: '0.19',
        sold_at: '2026-12-10T09:00:00',
      }),
    ],
    ...overrides,
  }
}

describe('mapSalesPerformance', () => {
  it('FR-REP-04: copia los KPIs del backend sin recalcularlos', () => {
    const model = mapSalesPerformance(performance())

    expect(model.totalSales).toBe(3)
    expect(model.totalRevenue).toBe('620.19')
    expect(model.averageSale).toBe('206.73')
  })

  it('FR-REP-04: agrupa la serie diaria en el cliente con decimal.js', () => {
    const model = mapSalesPerformance(
      performance({
        sales_records: [
          record({ id: 1, total_amount: '0.10', sold_at: '2026-12-11T10:00:00' }),
          record({ id: 2, total_amount: '19.99', sold_at: '2026-12-11T18:00:00' }),
          record({ id: 3, total_amount: '5.00', sold_at: '2026-12-10T09:00:00' }),
        ],
      }),
    )

    expect(model.daily).toEqual([
      {
        date: '2026-12-10',
        label: formatDate('2026-12-10'),
        total: '5.00',
        value: 5,
        count: 1,
      },
      {
        date: '2026-12-11',
        label: formatDate('2026-12-11'),
        total: '20.09',
        value: 20.09,
        count: 2,
      },
    ])
  })

  it('FR-REP-04: proyecta las ventas del período para la tabla', () => {
    const model = mapSalesPerformance(performance())

    expect(model.records[0]).toEqual({
      id: 45,
      folio: '#45',
      soldAt: formatDateTime('2026-12-11T10:00:00'),
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
      total: formatMoney('500.00'),
    })
  })

  it('FR-REP-04: sin ventas la serie queda vacía y no se inventan puntos', () => {
    const model = mapSalesPerformance(
      performance({
        total_sales_count: 0,
        total_revenue: '0',
        average_sale: '0',
        sales_records: [],
      }),
    )

    expect(model.daily).toEqual([])
    expect(model.records).toEqual([])
  })
})
