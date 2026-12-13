import Decimal from 'decimal.js'
import { z } from 'zod'

export const PRICE_INPUT_PATTERN = /^\d+([.,]\d{1,2})?$/

export const INTEGER_INPUT_PATTERN = /^\d+$/

function toDecimal(value: string): Decimal | null {
  try {
    return new Decimal(value.replace(',', '.'))
  } catch {
    return null
  }
}

function priceField(requiredMessage: string) {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .refine(
      (value) => PRICE_INPUT_PATTERN.test(value),
      'Usa un número con hasta 2 decimales.',
    )
    .refine(
      (value) => toDecimal(value)?.gt(0) ?? false,
      'El importe debe ser mayor que 0.',
    )
    .transform((value) => value.replace(',', '.'))
}

/**
 * Mirrors the backend `InventoryBatchCreate` schema (SPEC `FR-INV-03`). Native
 * controls produce strings, so ids, quantities and money are validated as
 * strings and converted when building the payload.
 */
export const receiveBatchSchema = z.object({
  product_id: z
    .string()
    .min(1, 'Selecciona un producto.')
    .refine(
      (value) =>
        INTEGER_INPUT_PATTERN.test(value) && Number.parseInt(value, 10) > 0,
      'Selecciona un producto.',
    ),
  supplier_id: z
    .string()
    .refine(
      (value) => value === '' || INTEGER_INPUT_PATTERN.test(value),
      'Selecciona un proveedor válido.',
    ),
  batch_number: z
    .string()
    .trim()
    .max(50, 'El número de lote no puede superar los 50 caracteres.'),
  initial_quantity: z
    .string()
    .trim()
    .min(1, 'Ingresa la cantidad inicial.')
    .regex(INTEGER_INPUT_PATTERN, 'La cantidad debe ser un número entero.')
    .refine(
      (value) => Number.parseInt(value, 10) > 0,
      'La cantidad debe ser mayor que 0.',
    ),
  cost_price: priceField('Ingresa el costo unitario.'),
  selling_price: priceField('Ingresa el precio de venta.'),
  expiration_date: z.string(),
  notes: z.string(),
})

export type ReceiveBatchFormValues = z.infer<typeof receiveBatchSchema>
