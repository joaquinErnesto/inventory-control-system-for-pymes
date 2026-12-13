export type { CustomerFormValues } from './validators/customerSchema'

export type CustomerDto = {
  id: number
  name: string
  identification_number: string | null
  phone: string | null
  email: string | null
  address: string | null
  created_at: string
}

export type CustomerPayload = {
  name: string
  identification_number: string | null
  phone: string | null
  email: string | null
  address: string | null
}

export type CustomerRow = {
  id: number
  name: string
  identification: string | null
  phone: string | null
  email: string | null
  address: string | null
  // B7: `GET /customers` does not expose sale aggregates yet.
  purchasesLabel: string
  lastPurchaseLabel: string
  totalLabel: string
}

/**
 * Minimal customer identity used when a sale needs to reference a customer.
 */
export type CustomerSummary = {
  id: number
  name: string
  identificationNumber: string | null
  phone: string | null
}

export type CustomerFormState =
  | { mode: 'create' }
  | { mode: 'edit'; customer: CustomerRow }
