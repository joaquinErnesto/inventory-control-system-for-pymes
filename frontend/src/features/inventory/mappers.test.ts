import { describe, expect, it } from 'vitest'
import type { ApiListResponse } from '../../shared/types/api'
import { formatDate, formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import { mapBatches, mapBatchAudit, mapBatchDetail, mapBatchFormToPayload, mapCatalogNames, mapReceiveSummary } from './mappers'
import type { BatchAuditDto, CatalogItemDto, InventoryBatchDto } from './types'

function batch(
  overrides: Partial<InventoryBatchDto> = {},
): InventoryBatchDto {
  return {
    id: 1,
    product_id: 11,
    supplier_id: 4,
    batch_number: 'B-LEC-001',
    initial_quantity: 60,
    current_quantity: 14,
    cost_price: '180.00',
    selling_price: '250.00',
    expiration_date: '2026-12-18',
    notes: null,
    created_by_user_id: 1,
    received_date: '2026-11-18T09:30:00',
    ...overrides,
  }
}

function listResponse(
  data: InventoryBatchDto[],
): ApiListResponse<InventoryBatchDto> {
  return {
    success: true,
    data,
    pagination: {
      page: 1,
      page_size: 20,
      total_items: data.length,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    },
  }
}

function catalogResponse(
  data: CatalogItemDto[],
): ApiListResponse<CatalogItemDto> {
  return {
    success: true,
    data,
    pagination: {
      page: 1,
      page_size: 100,
      total_items: data.length,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    },
  }
}

describe('mapBatches', () => {
  it('FR-INV-01: resuelve producto y proveedor por catálogo', () => {
    const page = mapBatches(
      listResponse([batch()]),
      new Map([[11, 'Leche entera 1L']]),
      new Map([[4, 'Distribuidora Oriente']]),
    )

    expect(page.items[0].productName).toBe('Leche entera 1L')
    expect(page.items[0].supplierName).toBe('Distribuidora Oriente')
  })

  it('FR-INV-01: cae a — cuando el catálogo no contiene el id', () => {
    const page = mapBatches(
      listResponse([batch({ product_id: 999, supplier_id: 998 })]),
      new Map(),
      new Map(),
    )

    expect(page.items[0].productName).toBeNull()
    expect(page.items[0].supplierName).toBeNull()
  })

  it('FR-INV-01: un lote sin proveedor no inventa un nombre', () => {
    const page = mapBatches(
      listResponse([batch({ supplier_id: null })]),
      new Map([[11, 'Leche entera 1L']]),
      new Map([[4, 'Distribuidora Oriente']]),
    )

    expect(page.items[0].supplierName).toBeNull()
  })

  it('FR-INV-01: formatea fechas, dinero y cantidades del DTO', () => {
    const page = mapBatches(listResponse([batch()]))
    const row = page.items[0]

    expect(row.receivedAt).toBe(formatDateTime('2026-11-18T09:30:00'))
    expect(row.expiresAt).toBe(formatDate('2026-12-18'))
    expect(row.costPrice).toBe(formatMoney('180.00'))
    expect(row.sellingPrice).toBe(formatMoney('250.00'))
    expect(row.initialQuantity).toBe(60)
    expect(row.currentQuantity).toBe(14)
    expect(row.batchNumber).toBe('B-LEC-001')
  })

  it('FR-INV-01: conserva el lote sin número como vacío', () => {
    const page = mapBatches(listResponse([batch({ batch_number: null })]))

    expect(page.items[0].batchNumber).toBeNull()
  })

  it('FR-INV-01: no expone un vencimiento que el backend no envía', () => {
    const page = mapBatches(listResponse([batch({ expiration_date: null })]))

    expect(page.items[0].expiresAt).toBeNull()
  })

  it('FR-INV-01: mapea la paginación del backend', () => {
    const response = listResponse([batch()])
    response.pagination = {
      page: 2,
      page_size: 20,
      total_items: 45,
      total_pages: 3,
      has_next: true,
      has_previous: true,
    }

    const page = mapBatches(response)

    expect(page.pagination).toEqual({
      page: 2,
      pageSize: 20,
      totalItems: 45,
      totalPages: 3,
      hasNext: true,
      hasPrevious: true,
    })
  })
})

describe('mapBatchDetail', () => {
  it('FR-INV-05: formatea los datos del lote recibido', () => {
    const detail = mapBatchDetail(batch())

    expect(detail).toEqual({
      id: 1,
      batchNumber: 'B-LEC-001',
      receivedAt: formatDateTime('2026-11-18T09:30:00'),
      expiresAt: formatDate('2026-12-18'),
      initialQuantity: 60,
      currentQuantity: 14,
      costPrice: formatMoney('180.00'),
      sellingPrice: formatMoney('250.00'),
      notes: null,
    })
  })

  it('FR-INV-05: recorta las notas y conserva el lote sin número', () => {
    const detail = mapBatchDetail(
      batch({ batch_number: null, notes: '  Factura 0042  ' }),
    )

    expect(detail.batchNumber).toBeNull()
    expect(detail.notes).toBe('Factura 0042')
  })
})

function audit(): BatchAuditDto {
  return {
    batch_id: 77,
    product_name: 'Leche entera 1L',
    batch_number: 'B-LEC-002',
    initial_quantity: 60,
    current_quantity: 60,
    audit_trail: [
      {
        performed_at: '2026-12-10T09:30:00',
        type: 'IN',
        quantity_change: 60,
        user_id: 1,
        sale_id: null,
        loss_id: null,
        notes: '  Recepción  ',
      },
      {
        performed_at: '2026-12-11T11:00:00',
        type: 'ADJUSTMENT',
        quantity_change: -2,
        user_id: 2,
        sale_id: null,
        loss_id: null,
        notes: null,
      },
    ],
  }
}

describe('mapBatchAudit', () => {
  it('FR-INV-06: traduce los tipos y formatea la auditoría', () => {
    const rows = mapBatchAudit(audit())

    expect(rows).toEqual([
      {
        id: '2026-12-10T09:30:00-0',
        performedAt: formatDateTime('2026-12-10T09:30:00'),
        typeLabel: 'Entrada',
        quantity: 60,
        quantityLabel: '+60',
        balanceLabel: '60',
        notes: 'Recepción',
      },
      {
        id: '2026-12-11T11:00:00-1',
        performedAt: formatDateTime('2026-12-11T11:00:00'),
        typeLabel: 'Ajuste',
        quantity: -2,
        quantityLabel: '-2',
        balanceLabel: '58',
        notes: null,
      },
    ])
  })

  it('FR-INV-07: calcula el saldo corrido ascendente desde la cantidad inicial', () => {
    const rows = mapBatchAudit({
      ...audit(),
      audit_trail: [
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
          performed_at: '2026-12-10T09:30:00',
          type: 'IN',
          quantity_change: 60,
          user_id: 1,
          sale_id: null,
          loss_id: null,
          notes: 'Recepción',
        },
        {
          performed_at: '2026-12-12T08:00:00',
          type: 'LOSS',
          quantity_change: -2,
          user_id: 2,
          sale_id: null,
          loss_id: 4,
          notes: null,
        },
      ],
    })

    expect(rows.map((row) => row.performedAt)).toEqual([
      formatDateTime('2026-12-10T09:30:00'),
      formatDateTime('2026-12-11T11:00:00'),
      formatDateTime('2026-12-12T08:00:00'),
    ])
    expect(rows.map((row) => row.balanceLabel)).toEqual(['60', '50', '48'])
  })

  it('FR-INV-07: la entrada inicial no se suma dos veces al saldo', () => {
    const rows = mapBatchAudit({
      ...audit(),
      audit_trail: [
        {
          performed_at: '2026-12-10T09:30:00',
          type: 'IN',
          quantity_change: 60,
          user_id: 1,
          sale_id: null,
          loss_id: null,
          notes: null,
        },
      ],
    })

    expect(rows[0].balanceLabel).toBe('60')
  })

  it('FR-INV-06: conserva un tipo desconocido sin inventar etiqueta', () => {
    const rows = mapBatchAudit({
      ...audit(),
      audit_trail: [
        {
          performed_at: '2026-12-12T08:00:00',
          type: 'TRANSFER',
          quantity_change: 5,
          user_id: 1,
          sale_id: null,
          loss_id: null,
          notes: null,
        },
      ],
    })

    expect(rows[0].typeLabel).toBe('TRANSFER')
  })
})

describe('mapBatchFormToPayload', () => {
  it('FR-INV-03: convierte el formulario al contrato de POST /batches', () => {
    expect(
      mapBatchFormToPayload({
        product_id: '11',
        supplier_id: '4',
        batch_number: '  B-LEC-002  ',
        initial_quantity: '60',
        cost_price: '180.00',
        selling_price: '250.00',
        expiration_date: '2026-12-18',
        notes: '  Factura 0042  ',
      }),
    ).toEqual({
      product_id: 11,
      supplier_id: 4,
      batch_number: 'B-LEC-002',
      initial_quantity: 60,
      cost_price: '180.00',
      selling_price: '250.00',
      expiration_date: '2026-12-18',
      notes: 'Factura 0042',
    })
  })

  it('FR-INV-03: envía null en los campos opcionales vacíos', () => {
    expect(
      mapBatchFormToPayload({
        product_id: '11',
        supplier_id: '',
        batch_number: '   ',
        initial_quantity: '5',
        cost_price: '10.00',
        selling_price: '20.00',
        expiration_date: '',
        notes: '',
      }),
    ).toEqual({
      product_id: 11,
      supplier_id: null,
      batch_number: null,
      initial_quantity: 5,
      cost_price: '10.00',
      selling_price: '20.00',
      expiration_date: null,
      notes: null,
    })
  })
})

describe('mapReceiveSummary', () => {
  it('FR-INV-04: calcula inversión y margen con decimal.js', () => {
    const summary = mapReceiveSummary({
      initial_quantity: '60',
      cost_price: '180.00',
      selling_price: '250.00',
    })

    expect(summary.quantityLabel).toBe('60')
    expect(summary.unitCostLabel).toBe(formatMoney('180.00'))
    expect(summary.totalInvestmentLabel).toBe(formatMoney('10800.00'))
    expect(summary.unitMarginLabel).toBe(formatMoney('70.00'))
    expect(summary.marginPercentLabel).toBe('28,0 %')
  })

  it('FR-INV-04: conserva precisión decimal en la inversión total', () => {
    const summary = mapReceiveSummary({
      initial_quantity: '3',
      cost_price: '33.33',
      selling_price: '50.00',
    })

    expect(summary.totalInvestmentLabel).toBe(formatMoney('99.99'))
  })

  it('FR-INV-04: acepta coma decimal mientras se escribe el formulario', () => {
    const summary = mapReceiveSummary({
      initial_quantity: '2',
      cost_price: '180,50',
      selling_price: '250,00',
    })

    expect(summary.totalInvestmentLabel).toBe(formatMoney('361.00'))
    expect(summary.unitMarginLabel).toBe(formatMoney('69.50'))
  })

  it('FR-INV-04: muestra — mientras faltan datos válidos, sin valores fijos', () => {
    const summary = mapReceiveSummary({
      initial_quantity: '',
      cost_price: '',
      selling_price: '',
    })

    expect(summary).toEqual({
      quantityLabel: '—',
      unitCostLabel: '—',
      totalInvestmentLabel: '—',
      unitMarginLabel: '—',
      marginPercentLabel: '—',
    })
  })

  it('FR-INV-04: ignora cantidades y precios inválidos o no positivos', () => {
    const summary = mapReceiveSummary({
      initial_quantity: '0',
      cost_price: 'abc',
      selling_price: '0',
    })

    expect(summary.totalInvestmentLabel).toBe('—')
    expect(summary.unitMarginLabel).toBe('—')
    expect(summary.marginPercentLabel).toBe('—')
  })

  it('FR-INV-04: expone un margen negativo cuando el costo supera la venta', () => {
    const summary = mapReceiveSummary({
      initial_quantity: '4',
      cost_price: '200.00',
      selling_price: '150.00',
    })

    expect(summary.unitMarginLabel).toBe(formatMoney('-50.00'))
    expect(summary.marginPercentLabel).toBe('-33,3 %')
  })
})

describe('mapCatalogNames', () => {
  it('FR-INV-01: indexa el catálogo por id', () => {
    const names = mapCatalogNames(
      catalogResponse([
        { id: 11, name: 'Leche entera 1L' },
        { id: 12, name: 'Pan de molde' },
      ]),
    )

    expect(names.get(11)).toBe('Leche entera 1L')
    expect(names.get(12)).toBe('Pan de molde')
    expect(names.get(13)).toBeUndefined()
  })
})
