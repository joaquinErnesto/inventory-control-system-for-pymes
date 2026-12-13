import { describe, expect, it } from 'vitest'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import type { ApiListResponse, PaginationMeta } from '../../shared/types/api'
import {
  mapPosProducts,
  mapSaleHistory,
  mapSaleReceipt,
  mapSellableBatches,
} from './mappers'
import type {
  PosProductDto,
  SaleListDto,
  SaleReceiptDto,
  SellableBatchDto,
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
  return {
    success: true,
    data,
    pagination: pagination(data.length),
  }
}

function product(overrides: Partial<PosProductDto> = {}): PosProductDto {
  return {
    id: 11,
    name: 'Leche entera 1L',
    sku_or_barcode: 'SKU-LEC-01',
    unit_of_measure: 'Units',
    ...overrides,
  }
}

function batch(overrides: Partial<SellableBatchDto> = {}): SellableBatchDto {
  return {
    id: 31,
    product_id: 11,
    batch_number: 'B-LEC-001',
    current_quantity: 5,
    selling_price: '250.00',
    expiration_date: '2026-12-18',
    received_date: '2026-11-18T09:30:00',
    ...overrides,
  }
}

describe('mapPosProducts', () => {
  it('FR-SALES-01: proyecta nombre, SKU y unidad sin inventar datos', () => {
    const products = mapPosProducts(listResponse([product()]))

    expect(products).toEqual([
      {
        id: 11,
        name: 'Leche entera 1L',
        sku: 'SKU-LEC-01',
        unitLabel: 'Unidades',
      },
    ])
  })

  it('FR-SALES-01: usa — cuando el producto no tiene SKU', () => {
    const products = mapPosProducts(
      listResponse([product({ sku_or_barcode: null })]),
    )

    expect(products[0].sku).toBeNull()
  })
})

describe('mapSellableBatches', () => {
  it('FR-SALES-01: usa el precio, stock y vencimiento reales del lote', () => {
    const batches = mapSellableBatches(listResponse([batch()]))

    expect(batches).toEqual([
      {
        id: 31,
        batchNumber: 'B-LEC-001',
        expiresAt: formatDate('2026-12-18'),
        availableQuantity: 5,
        sellingPrice: '250.00',
      },
    ])
  })

  it('FR-SALES-01: muestra — cuando el lote no tiene número ni vencimiento', () => {
    const batches = mapSellableBatches(
      listResponse([
        batch({ batch_number: null, expiration_date: null }),
      ]),
    )

    expect(batches[0].batchNumber).toBeNull()
    expect(batches[0].expiresAt).toBe('—')
  })
})

function sale(overrides: Partial<SaleListDto> = {}): SaleListDto {
  return {
    id: 45,
    customer_id: 7,
    user_id: 1,
    payment_method: 'Cash',
    payment_status: 'Paid',
    total_amount: '500.00',
    sold_at: '2026-12-11T10:00:00',
    ...overrides,
  }
}

function receipt(overrides: Partial<SaleReceiptDto> = {}): SaleReceiptDto {
  return {
    id: 45,
    sold_at: '2026-12-11T10:00:00',
    total_amount: '500.00',
    payment_method: 'Cash',
    payment_status: 'Paid',
    customer_id: 7,
    customer_name: 'Cliente Mostrador',
    user_id: 1,
    employee_username: 'admin_test',
    items: [
      {
        product_id: 11,
        product_name: 'Leche entera 1L',
        batch_id: 31,
        quantity_sold: 2,
        unit_price: '250.00',
        subtotal: '500.00',
      },
    ],
    ...overrides,
  }
}

describe('mapSaleHistory', () => {
  it('FR-SALES-08: resuelve cliente y cajero con los catálogos', () => {
    const page = mapSaleHistory(listResponse([sale()]), {
      customerNames: new Map([[7, 'Cliente Mostrador']]),
      userNames: new Map([[1, 'admin_test']]),
    })

    expect(page.items).toEqual([
      {
        id: 45,
        folio: '#45',
        soldAt: formatDateTime('2026-12-11T10:00:00'),
        customer: 'Cliente Mostrador',
        cashier: 'admin_test',
        paymentMethod: 'Efectivo',
        paymentStatus: 'Pagado',
        total: formatMoney('500.00'),
      },
    ])
  })

  it('FR-SALES-08: muestra el ID cuando B3 no trae el nombre', () => {
    const page = mapSaleHistory(
      listResponse([sale({ customer_id: 99, user_id: 42 })]),
      { customerNames: new Map(), userNames: new Map() },
    )

    expect(page.items[0].customer).toBe('#99')
    expect(page.items[0].cashier).toBe('#42')
  })

  it('FR-SALES-08: usa Consumidor final cuando la venta no tiene cliente', () => {
    const page = mapSaleHistory(
      listResponse([sale({ customer_id: null })]),
      { customerNames: new Map(), userNames: new Map() },
    )

    expect(page.items[0].customer).toBe('Consumidor final')
  })
})

describe('mapSaleReceipt', () => {
  it('FR-SALES-06: proyecta cliente, cajero, líneas, subtotal y total reales', () => {
    const model = mapSaleReceipt(receipt())

    expect(model).toEqual({
      id: 45,
      folio: '#45',
      soldAt: formatDateTime('2026-12-11T10:00:00'),
      customer: 'Cliente Mostrador',
      cashier: 'admin_test',
      paymentMethod: 'Efectivo',
      paymentStatus: 'Pagado',
      lines: [
        {
          productId: 11,
          batchId: 31,
          productName: 'Leche entera 1L',
          batchLabel: 'Lote #31',
          quantity: 2,
          unitPrice: formatMoney('250.00'),
          subtotal: formatMoney('500.00'),
        },
      ],
      subtotal: formatMoney('500.00'),
      total: formatMoney('500.00'),
    })
  })

  it('FR-SALES-06: el subtotal suma los subtotales del backend con decimal.js', () => {
    const model = mapSaleReceipt(
      receipt({
        total_amount: '20.19',
        items: [
          {
            product_id: 11,
            product_name: 'Leche entera 1L',
            batch_id: 31,
            quantity_sold: 2,
            unit_price: '0.10',
            subtotal: '0.20',
          },
          {
            product_id: 12,
            product_name: 'Pan de molde',
            batch_id: 32,
            quantity_sold: 1,
            unit_price: '19.99',
            subtotal: '19.99',
          },
        ],
      }),
    )

    expect(model.subtotal).toBe(formatMoney('20.19'))
    expect(model.subtotal).toBe(model.total)
  })

  it('FR-SALES-06: usa Consumidor final cuando la venta no tiene cliente', () => {
    const model = mapSaleReceipt(
      receipt({ customer_id: null, customer_name: null }),
    )

    expect(model.customer).toBe('Consumidor final')
  })
})
