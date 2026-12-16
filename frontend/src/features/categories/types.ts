export type { CategoryFormValues } from './validators/categorySchema'

export type CategoryDto = {
  id: number
  name: string
  description: string | null
  product_count: number
}

export type CategoryPayload = {
  name: string
  description: string | null
}

export type CategoryRow = {
  id: number
  name: string
  description: string | null
  productsLabel: string
}
