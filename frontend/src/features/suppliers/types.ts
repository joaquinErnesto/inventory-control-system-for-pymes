export type { SupplierFormValues } from './validators/supplierSchema'

export type SupplierDto = {
  id: number
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  is_active: boolean
  created_at: string
}

export type SupplierPayload = {
  name: string
  contact_person: string | null
  phone: string | null
  email: string | null
  address: string | null
  is_active: boolean
}

export type SupplierRow = {
  id: number
  name: string
  contactPerson: string | null
  phone: string | null
  email: string | null
  address: string | null
  isActive: boolean
  activeLabel: string
  // B7: `GET /suppliers` does not expose aggregates yet.
  batchesLabel: string
  lastEntryLabel: string
}
