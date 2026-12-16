import { describe, expect, it } from 'vitest'
import type { ApiListResponse, ApiSuccessResponse } from '../../shared/types/api'
import {
  mapCategoryNames,
  mapProductFormToPayload,
  mapProductMovements,
  mapProductToForm,
  mapProducts,
} from './mappers'
import type {
  CategoryDto,
  ProductDto,
  ProductMovementDto,
} from './types'

const product: ProductDto = {
  id: 11,
  category_id: 3,
  name: 'Producto alpha',
  description: null,
  sku_or_barcode: 'SKU-A',
  unit_of_measure: 'Kilograms',
  base_price: '45.90',
  min_stock_threshold: 4,
  is_active: true,
  created_at: '2026-12-01T09:00:00',
  stock: 42,
}

function listResponse(data: ProductDto[]): ApiListResponse<ProductDto> {
  return {
    success: true,
    data,
    pagination: {
      page: 2,
      page_size: 20,
      total_items: 45,
      total_pages: 3,
      has_next: true,
      has_previous: true,
    },
  }
}

function movement(overrides: Partial<ProductMovementDto> = {}): ProductMovementDto {
  return {
    id: 1,
    product_id: 11,
    product_name: 'Producto alpha',
    batch_id: 5,
    batch_number: 'B-PRO-001',
    user_id: 2,
    username: 'vendedor',
    quantity_changed: 5,
    transaction_type: 'IN',
    sale_id: null,
    loss_id: null,
    notes: 'Recepción',
    performed_at: '2026-12-02T10:30:00',
    ...overrides,
  }
}

function movementListResponse(
  data: ProductMovementDto[],
): ApiListResponse<ProductMovementDto> {
  return {
    success: true,
    data,
    pagination: {
      page: 1,
      page_size: 8,
      total_items: data.length,
      total_pages: 1,
      has_next: false,
      has_previous: false,
    },
  }
}

describe('products mappers', () => {
  it('FR-PROD-01: conserva la paginación del servidor y no cuenta filas', () => {
    const page = mapProducts(listResponse([product]))

    expect(page.pagination.totalItems).toBe(45)
    expect(page.pagination.page).toBe(2)
    expect(page.pagination.totalPages).toBe(3)
  })

  it('FR-PROD-01: traduce la unidad y formatea el precio con Intl', () => {
    const page = mapProducts(listResponse([product]))

    expect(page.items[0]).toMatchObject({
      id: 11,
      name: 'Producto alpha',
      sku: 'SKU-A',
      unitLabel: 'Kilogramos',
      minStockThreshold: 4,
      isActive: true,
      statusLabel: 'Activo',
    })
    expect(page.items[0].price).toMatch(/45,90/)
  })

  it('FR-PROD-07: la columna Stock usa el stock derivado del backend', () => {
    const page = mapProducts(listResponse([product]))

    expect(page.items[0].stock).toBe('42')
  })

  it('FR-PROD-07: un stock inválido cae a — y no inventa existencias', () => {
    const page = mapProducts(
      listResponse([{ ...product, stock: Number.NaN }]),
    )

    expect(page.items[0].stock).toBe('—')
  })

  it('FR-PROD-01: resuelve el nombre de categoría por lookup y cae a —', () => {
    const categories: ApiSuccessResponse<CategoryDto[]> = {
      success: true,
      data: [{ id: 3, name: 'Despensa', description: null }],
    }

    const resolved = mapProducts(listResponse([product]), mapCategoryNames(categories))
    const unresolved = mapProducts(listResponse([product]))

    expect(resolved.items[0].categoryName).toBe('Despensa')
    expect(unresolved.items[0].categoryName).toBeNull()
  })

  it('FR-PROD-01: tolera filas incompletas sin inventar valores', () => {
    const incomplete = {
      ...product,
      min_stock_threshold: null,
      is_active: null,
      unit_of_measure: 'Unknown',
    } as unknown as ProductDto

    const row = mapProducts(listResponse([incomplete])).items[0]

    expect(row.minStockThreshold).toBeNull()
    expect(row.isActive).toBeNull()
    expect(row.statusLabel).toBe('—')
    expect(row.unitLabel).toBe('—')
  })

  it('FR-PROD-04: mapea el producto al formulario y de vuelta al payload completo', () => {
    const form = mapProductToForm({
      ...product,
      description: 'Descripción',
      sku_or_barcode: null,
    })

    expect(form).toEqual({
      name: 'Producto alpha',
      category_id: '3',
      description: 'Descripción',
      sku_or_barcode: '',
      unit_of_measure: 'Kilograms',
      base_price: '45.90',
      min_stock_threshold: '4',
      is_active: true,
    })

    expect(
      mapProductFormToPayload({
        ...form,
        description: '   ',
        sku_or_barcode: '  ',
        base_price: '12.50',
      }),
    ).toEqual({
      name: 'Producto alpha',
      category_id: 3,
      description: null,
      sku_or_barcode: null,
      unit_of_measure: 'Kilograms',
      base_price: '12.50',
      min_stock_threshold: 4,
      is_active: true,
    })
  })

  it('FR-PROD-08: mapea movimientos con lote y usuario unidos por el backend', () => {
    const page = mapProductMovements(
      movementListResponse([
        movement(),
        movement({
          id: 2,
          quantity_changed: -2,
          transaction_type: 'OUT',
          notes: null,
        }),
        movement({ id: 3, transaction_type: 'UNKNOWN' }),
      ]),
    )

    expect(page.items[0]).toMatchObject({
      id: 1,
      typeLabel: 'Entrada',
      quantity: 5,
      batchLabel: 'B-PRO-001',
      userLabel: 'vendedor',
      notes: 'Recepción',
    })
    expect(page.items[0].performedAt).toContain('2026')
    expect(page.items[1]).toMatchObject({
      typeLabel: 'Salida',
      quantity: -2,
      notes: null,
    })
    expect(page.items[2].typeLabel).toBe('—')
  })

  it('FR-PROD-08: usa — cuando el DTO no trae lote ni usuario', () => {
    const page = mapProductMovements(
      movementListResponse([
        movement({ batch_number: null, username: null }),
      ]),
    )

    expect(page.items[0].batchLabel).toBe('—')
    expect(page.items[0].userLabel).toBe('—')
  })
})
