export type { CustomerFormValues } from './validators/customerSchema'

export type CustomerDto = {
  id: number
  name: string
  identification_number: string | null
  phone: string | null
  email: string | null
  address: string | null
  created_at: string
  purchase_count: number
  last_purchase_at: string | null
  total_purchased: string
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
