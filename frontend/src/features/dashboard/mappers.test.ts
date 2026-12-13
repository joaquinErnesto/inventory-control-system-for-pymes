import { describe, expect, it } from 'vitest'
import type {
  PaymentMethodValue,
  PaymentStatusValue,
  TransactionTypeValue,
  UnitOfMeasureValue,
} from '../../shared/constants/enums'
import type { ApiListResponse, PaginationMeta } from '../../shared/types/api'
import {
  mapExpiringSoon,
  mapLowStock,
  mapQuickCatalog,
  mapRecentSales,
  mapSalesKpi,
  mapTodayActivity,
  mapTransactionSummary,
} from './mappers'
import type {
  ExpiringBatchDto,
  InventoryTransactionDto,
  InventoryTransactionSummaryDto,
  ProductSummaryDto,
  SaleSummaryDto,
  SalesPerformanceDto,
} from './types'

const pagination: PaginationMeta = {
  page: 1,
  page_size: 5,
  total_items: 1,
  total_pages: 1,
  has_next: false,
  has_previous: false,
}

describe('mapSalesKpi', () => {
  it('FR-DASH-01: conserva los valores reales del reporte de ventas', () => {
    const dto: SalesPerformanceDto = {
      start_date: '2026-12-07T00:00:00',
      end_date: '2026-12-07T23:59:59',
      customer_id: null,
      total_sales_count: 20,
      total_revenue: '12845.00',
      average_sale: '642.25',
      sales_records: [],
    }

    const kpi = mapSalesKpi(dto)

    expect(kpi.salesCount).toBe(20)
    expect(kpi.revenue).toContain('12.845,00')
    expect(kpi.averageSale).toContain('642,25')
  })
})

describe('mapLowStock', () => {
  it('FR-DASH-01: deriva el faltante y traduce el estado', () => {
    const rows = mapLowStock({
      success: true,
      data: [
        {
          product_id: 7,
          product_name: 'Producto de prueba',
          current_stock: 2,
          min_threshold: 5,
          status: 'REORDER_NOW',
        },
        {
          product_id: 8,
          product_name: 'Producto en el mínimo',
          current_stock: 4,
          min_threshold: 4,
          status: 'AT_THRESHOLD',
        },
      ],
    })

    expect(rows[0]).toMatchObject({
      productId: 7,
      shortage: '3',
      statusLabel: 'Reponer ya',
    })
    expect(rows[1]).toMatchObject({ shortage: '0', statusLabel: 'En el mínimo' })
  })

  it('FR-DASH-01: muestra un guion cuando el estado no es conocido', () => {
    const rows = mapLowStock({
      success: true,
      data: [
        {
          product_id: 9,
          product_name: 'Producto con estado nuevo',
          current_stock: 0,
          min_threshold: 2,
          status: 'UNKNOWN_STATUS',
        },
      ],
    })

    expect(rows[0]?.statusLabel).toBe('—')
  })

  it('FR-DASH-03: muestra un guion cuando faltan el stock o el umbral', () => {
    const rows = mapLowStock({
      success: true,
      data: [
        {
          product_id: 10,
          product_name: 'Producto incompleto',
          current_stock: null as unknown as number,
          min_threshold: null as unknown as number,
          status: 'REORDER_NOW',
        },
      ],
    })

    expect(rows[0]?.shortage).toBe('—')
  })
})

describe('mapExpiringSoon', () => {
  it('FR-DASH-01: muestra la fecha de vencimiento y conserva los días restantes', () => {
    const dto: ExpiringBatchDto = {
      product_name: 'Producto de prueba',
      batch_number: 'L-2026-01',
      current_quantity: 12,
      expiration_date: '2026-12-05',
      days_remaining: 3,
    }

    const rows = mapExpiringSoon({ success: true, data: [dto] })

    expect(rows[0]).toEqual({
      productName: 'Producto de prueba',
      batchNumber: 'L-2026-01',
      quantity: 12,
      expirationDate: '5 dic 2026',
      daysRemaining: 3,
    })
  })

  it('FR-DASH-01: usa un guion cuando el lote no tiene número', () => {
    const rows = mapExpiringSoon({
      success: true,
      data: [
        {
          product_name: 'Producto sin lote',
          batch_number: null,
          current_quantity: 1,
          expiration_date: '2026-12-06',
          days_remaining: 4,
        },
      ],
    })

    expect(rows[0]?.batchNumber).toBeNull()
  })
})

describe('mapRecentSales', () => {
  const sale: SaleSummaryDto = {
    id: 21,
    customer_id: 4,
    payment_method: 'Cash',
    payment_status: 'Paid',
    total_amount: '1500.00',
    sold_at: '2026-12-07T10:36:00',
  }

  it('FR-DASH-01: traduce método y estado de pago y conserva el total', () => {
    const response: ApiListResponse<SaleSummaryDto> = {
      success: true,
      data: [sale],
      pagination,
    }

    const page = mapRecentSales(response)

    expect(page.items[0]).toEqual({
      id: 21,
      soldAt: '7 dic 2026, 10:36',
      total: expect.stringContaining('1500,00'),
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
      customerLabel: 'Cliente #4',
    })
    expect(page.pagination.totalItems).toBe(1)
  })

  it('FR-DASH-01: muestra un guion cuando la venta no tiene cliente', () => {
    const page = mapRecentSales({
      success: true,
      data: [{ ...sale, customer_id: null }],
      pagination,
    })

    expect(page.items[0]?.customerLabel).toBe('—')
  })

  it('FR-DASH-01: no muta la respuesta del backend', () => {
    const response: ApiListResponse<SaleSummaryDto> = {
      success: true,
      data: [sale],
      pagination,
    }
    const snapshot = structuredClone(response)

    mapRecentSales(response)

    expect(response).toEqual(snapshot)
  })

  it('FR-DASH-01: muestra un guion cuando método o estado no son conocidos', () => {
    const page = mapRecentSales({
      success: true,
      data: [
        {
          ...sale,
          payment_method: 'Crypto' as PaymentMethodValue,
          payment_status: 'Unknown' as PaymentStatusValue,
        },
      ],
      pagination,
    })

    expect(page.items[0]?.paymentMethod).toBe('—')
    expect(page.items[0]?.paymentStatus).toBe('—')
  })
})

describe('mapTodayActivity', () => {
  const transaction: InventoryTransactionDto = {
    id: 9,
    product_id: 3,
    batch_id: 2,
    user_id: 1,
    quantity_changed: -2,
    transaction_type: 'OUT',
    sale_id: 21,
    loss_id: null,
    notes: null,
    performed_at: '2026-12-07T11:05:00',
  }

  it('FR-DASH-01: traduce el tipo y conserva la cantidad y la hora', () => {
    const page = mapTodayActivity({
      success: true,
      data: [transaction],
      pagination,
    })

    expect(page.items[0]).toEqual({
      id: 9,
      typeLabel: 'Salida',
      productLabel: 'Producto #3',
      quantityChanged: -2,
      performedAt: '7 dic 2026, 11:05',
    })
  })

  it('FR-DASH-01: muestra un guion cuando el tipo no es conocido', () => {
    const page = mapTodayActivity({
      success: true,
      data: [
        {
          ...transaction,
          transaction_type: 'TRANSFER' as TransactionTypeValue,
        },
      ],
      pagination,
    })

    expect(page.items[0]?.typeLabel).toBe('—')
  })
})

describe('mapTransactionSummary', () => {
  it('FR-DASH-02: conserva los conteos del resumen del empleado', () => {
    const summary: InventoryTransactionSummaryDto = {
      total_transactions: 18,
      incoming_transactions: 6,
      outgoing_transactions: 12,
      loss_transactions: 1,
      adjustment_transactions: 2,
    }

    expect(mapTransactionSummary({ success: true, data: summary })).toEqual({
      total: 18,
      incoming: 6,
      outgoing: 12,
      losses: 1,
      adjustments: 2,
    })
  })
})

describe('mapQuickCatalog', () => {
  const product: ProductSummaryDto = {
    id: 5,
    category_id: 1,
    name: 'Café molido',
    description: null,
    sku_or_barcode: null,
    unit_of_measure: 'Kilograms',
    base_price: '320.00',
    min_stock_threshold: 4,
    is_active: true,
    created_at: '2026-12-01T09:00:00',
  }

  it('FR-DASH-02: traduce la unidad y conserva nombre y precio', () => {
    const page = mapQuickCatalog({ success: true, data: [product], pagination })

    expect(page.items[0]?.name).toBe('Café molido')
    expect(page.items[0]?.unitLabel).toBe('Kilogramos')
    expect(page.items[0]?.price).toContain('320,00')
    expect(page.pagination.totalItems).toBe(1)
  })

  it('FR-DASH-02: muestra un guion cuando la unidad no es conocida', () => {
    const page = mapQuickCatalog({
      success: true,
      data: [{ ...product, unit_of_measure: 'Gallons' as UnitOfMeasureValue }],
      pagination,
    })

    expect(page.items[0]?.unitLabel).toBe('—')
  })
})
