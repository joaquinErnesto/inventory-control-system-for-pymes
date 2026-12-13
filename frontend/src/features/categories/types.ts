export type { CategoryFormValues } from './validators/categorySchema'

export type CategoryDto = {
  id: number
  name: string
  description: string | null
}

export type CategoryPayload = {
  name: string
  description: string | null
}

export type CategoryRow = {
  id: number
  name: string
  description: string | null
  // B7: `GET /categories` does not expose a product count yet.
  productsLabel: string
}
