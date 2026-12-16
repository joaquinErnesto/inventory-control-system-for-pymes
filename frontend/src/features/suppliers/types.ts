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
  batch_count: number
  last_entry_at: string | null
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
  batchesLabel: string
  lastEntryLabel: string
}
