import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse } from '../../shared/types/api'
import type {
  CustomerDto,
  CustomerFormValues,
  CustomerPayload,
  CustomerRow,
  CustomerSummary,
} from './types'

function optionalText(value: string | null): string | null {
  return value?.trim() || null
}

export function mapCustomers(
  response: ApiListResponse<CustomerDto>,
): PageModel<CustomerRow> {
  return mapPage(response, (customer) => ({
    id: customer.id,
    name: customer.name,
    identification: optionalText(customer.identification_number),
    phone: optionalText(customer.phone),
    email: optionalText(customer.email),
    address: optionalText(customer.address),
    // B7: `GET /customers` does not expose sale aggregates yet.
    purchasesLabel: '—',
    lastPurchaseLabel: '—',
    totalLabel: '—',
  }))
}

export function mapCustomerToSummary(customer: CustomerDto): CustomerSummary {
  return {
    id: customer.id,
    name: customer.name,
    identificationNumber: optionalText(customer.identification_number),
    phone: optionalText(customer.phone),
  }
}

export function mapCustomerToForm(customer: CustomerDto): CustomerFormValues {
  return {
    name: customer.name,
    identification_number: customer.identification_number ?? '',
    phone: customer.phone ?? '',
    email: customer.email ?? '',
    address: customer.address ?? '',
  }
}

export function mapCustomerRowToForm(customer: CustomerRow): CustomerFormValues {
  return {
    name: customer.name,
    identification_number: customer.identification ?? '',
    phone: customer.phone ?? '',
    email: customer.email ?? '',
    address: customer.address ?? '',
  }
}

export function mapCustomerFormToPayload(
  values: CustomerFormValues,
): CustomerPayload {
  return {
    name: values.name.trim(),
    identification_number: values.identification_number.trim() || null,
    phone: values.phone.trim() || null,
    email: values.email.trim() || null,
    address: values.address.trim() || null,
  }
}
