import { describe, expect, it } from 'vitest'
import { formatUnits } from '../../shared/lib/counts'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import {
  mapBatchAuditReport,
  mapBatchPicker,
  mapExpiringBatches,
  mapLowStock,
  mapSalesPerformance,
} from './mappers'
import type {
  BatchAuditReportDto,
  BatchPickerDto,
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
    category_name: 'Lácteos',
    last_entry_at: '2026-11-18T09:30:00',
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
      categoryName: 'Lácteos',
      lastEntryLabel: formatDateTime('2026-11-18T09:30:00'),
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
    batch_id: 31,
    product_id: 11,
    product_name: 'Leche entera 1L',
    batch_number: 'B-LEC-001',
    supplier: 'Distribuidora Oriente',
    current_quantity: 4,
    cost_price: '180.00',
    selling_price: '250.00',
    expiration_date: '2026-12-14',
    days_remaining: 3,
    ...overrides,
  }
}

describe('mapExpiringBatches', () => {
  it('FR-REP-03: proyecta lote, cantidad, vencimiento, días, proveedor y precios', () => {
    const rows = mapExpiringBatches([expiring()])

    expect(rows[0]).toMatchObject({
      batchId: 31,
      productId: 11,
      productName: 'Leche entera 1L',
      batchLabel: 'B-LEC-001',
      supplierName: 'Distribuidora Oriente',
      quantity: 4,
      quantityLabel: formatUnits(4),
      costPriceLabel: formatMoney('180.00'),
      sellingPriceLabel: formatMoney('250.00'),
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

  it('FR-REP-03: usa — cuando el lote no tiene número ni proveedor', () => {
    const rows = mapExpiringBatches([
      expiring({ batch_number: null, supplier: null }),
    ])

    expect(rows[0].batchLabel).toBe('—')
    expect(rows[0].supplierName).toBeNull()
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

function pickerBatch(overrides: Partial<BatchPickerDto> = {}): BatchPickerDto {
  return {
    id: 7,
    batch_number: 'B-LEC-001',
    current_quantity: 14,
    expiration_date: '2026-12-31',
    received_date: '2026-12-01T09:00:00',
    ...overrides,
  }
}

describe('mapBatchPicker', () => {
  it('FR-REP-07: proyecta solo los campos del lote que devuelve la API', () => {
    const page = mapBatchPicker({
      success: true,
      data: [pickerBatch()],
      pagination: {
        page: 1,
        page_size: 20,
        total_items: 1,
        total_pages: 1,
        has_next: false,
        has_previous: false,
      },
    })

    expect(page.items).toEqual([
      {
        id: 7,
        batchLabel: 'B-LEC-001',
        currentQuantity: 14,
        expiresAt: formatDate('2026-12-31'),
        receivedAt: formatDateTime('2026-12-01T09:00:00'),
      },
    ])
    expect(page.pagination.totalItems).toBe(1)
  })

  it('FR-REP-07: usa el ID cuando el lote no tiene número', () => {
    const page = mapBatchPicker({
      success: true,
      data: [pickerBatch({ batch_number: null, expiration_date: null })],
      pagination: {
        page: 1,
        page_size: 20,
        total_items: 1,
        total_pages: 1,
        has_next: false,
        has_previous: false,
      },
    })

    expect(page.items[0].batchLabel).toBe('#7')
    expect(page.items[0].expiresAt).toBeNull()
  })
})

describe('mapBatchAuditReport', () => {
  it('FR-REP-07: calcula el saldo corrido desde la cantidad inicial', () => {
    const report: BatchAuditReportDto = {
      batch_id: 7,
      product_name: 'Leche entera 1L',
      batch_number: 'B-LEC-001',
      initial_quantity: 60,
      current_quantity: 44,
      audit_trail: [
        {
          performed_at: '2026-12-10T09:30:00',
          type: 'IN',
          quantity_change: 60,
          user_id: 1,
          sale_id: null,
          loss_id: null,
          notes: 'Recepción',
        },
        {
          performed_at: '2026-12-11T11:00:00',
          type: 'OUT',
          quantity_change: -10,
          user_id: 2,
          sale_id: 9,
          loss_id: null,
          notes: null,
        },
        {
          performed_at: '2026-12-12T08:00:00',
          type: 'LOSS',
          quantity_change: -6,
          user_id: 2,
          sale_id: null,
          loss_id: 4,
          notes: 'Envase roto',
        },
      ],
    }

    const rows = mapBatchAuditReport(report)

    expect(rows.map((row) => row.balanceLabel)).toEqual(['60', '50', '44'])
    expect(rows.map((row) => row.typeLabel)).toEqual([
      'Entrada',
      'Salida',
      'Pérdida',
    ])
    expect(rows[0]).toMatchObject({
      performedAt: formatDateTime('2026-12-10T09:30:00'),
      quantityLabel: '+60',
      notes: 'Recepción',
    })
  })
})
