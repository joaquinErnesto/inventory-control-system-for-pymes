import { formatCount } from '../../shared/lib/counts'
import { formatDateTime } from '../../shared/lib/dates'
import { mapPage, type PageModel } from '../../shared/lib/pagination'
import type { ApiListResponse } from '../../shared/types/api'
import type {
  SupplierDto,
  SupplierFormValues,
  SupplierPayload,
  SupplierRow,
} from './types'

function optionalText(value: string | null): string | null {
  return value?.trim() || null
}

export function mapSuppliers(
  response: ApiListResponse<SupplierDto>,
): PageModel<SupplierRow> {
  return mapPage(response, (supplier) => ({
    id: supplier.id,
    name: supplier.name,
    contactPerson: optionalText(supplier.contact_person),
    phone: optionalText(supplier.phone),
    email: optionalText(supplier.email),
    address: optionalText(supplier.address),
    isActive: supplier.is_active,
    activeLabel: supplier.is_active ? 'Activo' : 'Inactivo',
    batchesLabel: formatCount(supplier.batch_count),
    lastEntryLabel: formatDateTime(supplier.last_entry_at),
  }))
}

export function mapSupplierToForm(supplier: SupplierDto): SupplierFormValues {
  return {
    name: supplier.name,
    contact_person: supplier.contact_person ?? '',
    phone: supplier.phone ?? '',
    email: supplier.email ?? '',
    address: supplier.address ?? '',
    is_active: supplier.is_active,
  }
}

export function mapSupplierRowToForm(supplier: SupplierRow): SupplierFormValues {
  return {
    name: supplier.name,
    contact_person: supplier.contactPerson ?? '',
    phone: supplier.phone ?? '',
    email: supplier.email ?? '',
    address: supplier.address ?? '',
    is_active: supplier.isActive,
  }
}

export function mapSupplierFormToPayload(
  values: SupplierFormValues,
): SupplierPayload {
  return {
    name: values.name.trim(),
    contact_person: values.contact_person.trim() || null,
    phone: values.phone.trim() || null,
    email: values.email.trim() || null,
    address: values.address.trim() || null,
    is_active: values.is_active,
  }
}
