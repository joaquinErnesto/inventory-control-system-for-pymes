import { describe, expect, it } from 'vitest'
import { formatDateTime } from '../../shared/lib/dates'
import { formatMoney } from '../../shared/lib/money'
import type { ApiListResponse } from '../../shared/types/api'
import {
  mapCustomerFormToPayload,
  mapCustomers,
  mapCustomerRowToForm,
  mapCustomerToForm,
  mapCustomerToSummary,
} from './mappers'
import type { CustomerDto } from './types'

function customer(overrides: Partial<CustomerDto> = {}): CustomerDto {
  return {
    id: 7,
    name: 'Juan Pérez',
    identification_number: '90010100123',
    phone: '+53 555-2001',
    email: 'juan.perez@example.com',
    address: 'Baracoa, Guantánamo',
    created_at: '2026-11-18T09:30:00',
    purchase_count: 4,
    last_purchase_at: '2026-11-18T09:30:00',
    total_purchased: '150.50',
    ...overrides,
  }
}

function listResponse(data: CustomerDto[]): ApiListResponse<CustomerDto> {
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

describe('customers mappers', () => {
  it('FR-CUST-01: conserva la paginación del servidor', () => {
    const page = mapCustomers(listResponse([customer()]))

    expect(page.pagination.totalItems).toBe(45)
    expect(page.pagination.page).toBe(2)
    expect(page.pagination.totalPages).toBe(3)
    expect(page.items).toHaveLength(1)
  })

  it('FR-CUST-03: Compras, Última compra y Total usan los agregados del backend', () => {
    const page = mapCustomers(listResponse([customer()]))

    expect(page.items[0].purchasesLabel).toBe('4')
    expect(page.items[0].lastPurchaseLabel).toBe(
      formatDateTime('2026-11-18T09:30:00'),
    )
    expect(page.items[0].totalLabel).toBe(formatMoney('150.50'))
  })

  it('FR-CUST-03: un cliente sin ventas muestra 0, — y 0,00 CUP', () => {
    const page = mapCustomers(
      listResponse([
        customer({
          purchase_count: 0,
          last_purchase_at: null,
          total_purchased: '0.00',
        }),
      ]),
    )

    expect(page.items[0].purchasesLabel).toBe('0')
    expect(page.items[0].lastPurchaseLabel).toBe(formatDateTime(null))
    expect(page.items[0].totalLabel).toBe(formatMoney('0.00'))
  })

  it('FR-CUST-01: recorta los textos opcionales', () => {
    const page = mapCustomers(
      listResponse([
        customer({
          identification_number: '  ',
          phone: null,
          email: '  ',
          address: null,
        }),
      ]),
    )

    expect(page.items[0]).toMatchObject({
      identification: null,
      phone: null,
      email: null,
      address: null,
    })
  })

  it('FR-CUST-01: mapea el cliente al formulario desde el DTO y desde la fila', () => {
    const expected = {
      name: 'Juan Pérez',
      identification_number: '90010100123',
      phone: '+53 555-2001',
      email: 'juan.perez@example.com',
      address: 'Baracoa, Guantánamo',
    }

    expect(mapCustomerToForm(customer())).toEqual(expected)
    expect(
      mapCustomerRowToForm(mapCustomers(listResponse([customer()])).items[0]),
    ).toEqual(expected)

    expect(
      mapCustomerRowToForm({
        id: 8,
        name: 'Cliente sin datos',
        identification: null,
        phone: null,
        email: null,
        address: null,
        purchasesLabel: '0',
        lastPurchaseLabel: '-',
        totalLabel: '-',
      }),
    ).toEqual({
      name: 'Cliente sin datos',
      identification_number: '',
      phone: '',
      email: '',
      address: '',
    })

    expect(
      mapCustomerToForm(
        customer({
          identification_number: null,
          phone: null,
          email: null,
          address: null,
        }),
      ),
    ).toEqual({
      ...expected,
      identification_number: '',
      phone: '',
      email: '',
      address: '',
    })
  })

  it('FR-CUST-01: convierte los textos vacíos en null para el contrato', () => {
    expect(
      mapCustomerFormToPayload({
        name: '  Juan Pérez  ',
        identification_number: '   ',
        phone: '',
        email: '  ',
        address: '  ',
      }),
    ).toEqual({
      name: 'Juan Pérez',
      identification_number: null,
      phone: null,
      email: null,
      address: null,
    })
  })

  it('FR-CUST-02: reduce el cliente a la identidad que usa una venta', () => {
    expect(mapCustomerToSummary(customer())).toEqual({
      id: 7,
      name: 'Juan Pérez',
      identificationNumber: '90010100123',
      phone: '+53 555-2001',
    })

    expect(
      mapCustomerToSummary(
        customer({ identification_number: '  ', phone: null }),
      ),
    ).toEqual({
      id: 7,
      name: 'Juan Pérez',
      identificationNumber: null,
      phone: null,
    })
  })
})
