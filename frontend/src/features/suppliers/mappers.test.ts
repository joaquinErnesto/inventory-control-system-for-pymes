import { describe, expect, it } from 'vitest'
import { formatDateTime } from '../../shared/lib/dates'
import type { ApiListResponse } from '../../shared/types/api'
import {
  mapSuppliers,
  mapSupplierFormToPayload,
  mapSupplierRowToForm,
  mapSupplierToForm,
} from './mappers'
import type { SupplierDto } from './types'

function supplier(overrides: Partial<SupplierDto> = {}): SupplierDto {
  return {
    id: 7,
    name: 'Distribuidora Oriente',
    contact_person: 'Marta Sánchez',
    phone: '+53 21 64 2210',
    email: 'ventas@oriente.cu',
    address: 'Calle Martí #104, Guantánamo',
    is_active: true,
    created_at: '2026-11-18T09:30:00',
    batch_count: 4,
    last_entry_at: '2026-11-18T09:30:00',
    ...overrides,
  }
}

function listResponse(data: SupplierDto[]): ApiListResponse<SupplierDto> {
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

describe('suppliers mappers', () => {
  it('FR-SUP-01: conserva la paginación del servidor', () => {
    const page = mapSuppliers(listResponse([supplier()]))

    expect(page.pagination.totalItems).toBe(45)
    expect(page.pagination.page).toBe(2)
    expect(page.pagination.totalPages).toBe(3)
    expect(page.items).toHaveLength(1)
  })

  it('FR-SUP-03: Lotes y Última entrada usan los agregados del backend', () => {
    const page = mapSuppliers(listResponse([supplier()]))

    expect(page.items[0].batchesLabel).toBe('4')
    expect(page.items[0].lastEntryLabel).toBe(
      formatDateTime('2026-11-18T09:30:00'),
    )
  })

  it('FR-SUP-03: un proveedor sin lotes muestra 0 y —', () => {
    const page = mapSuppliers(
      listResponse([supplier({ batch_count: 0, last_entry_at: null })]),
    )

    expect(page.items[0].batchesLabel).toBe('0')
    expect(page.items[0].lastEntryLabel).toBe(formatDateTime(null))
  })

  it('FR-SUP-02: recorta los textos opcionales y marca el estado', () => {
    const page = mapSuppliers(
      listResponse([
        supplier({
          contact_person: '  ',
          phone: null,
          email: '  ',
          address: null,
          is_active: false,
        }),
      ]),
    )

    expect(page.items[0]).toMatchObject({
      contactPerson: null,
      phone: null,
      email: null,
      address: null,
      isActive: false,
      activeLabel: 'Inactivo',
    })
  })

  it('FR-SUP-01: mapea el proveedor al formulario desde el DTO y desde la fila', () => {
    const expected = {
      name: 'Distribuidora Oriente',
      contact_person: 'Marta Sánchez',
      phone: '+53 21 64 2210',
      email: 'ventas@oriente.cu',
      address: 'Calle Martí #104, Guantánamo',
      is_active: true,
    }

    expect(mapSupplierToForm(supplier())).toEqual(expected)
    expect(
      mapSupplierRowToForm(mapSuppliers(listResponse([supplier()])).items[0]),
    ).toEqual(expected)

    expect(
      mapSupplierToForm(
        supplier({
          contact_person: null,
          phone: null,
          email: null,
          address: null,
        }),
      ),
    ).toEqual({
      ...expected,
      contact_person: '',
      phone: '',
      email: '',
      address: '',
    })
  })

  it('FR-SUP-02: convierte los textos vacíos en null para el contrato', () => {
    expect(
      mapSupplierFormToPayload({
        name: '  Distribuidora Oriente  ',
        contact_person: '   ',
        phone: '',
        email: '  ',
        address: '  ',
        is_active: false,
      }),
    ).toEqual({
      name: 'Distribuidora Oriente',
      contact_person: null,
      phone: null,
      email: null,
      address: null,
      is_active: false,
    })
  })
})
