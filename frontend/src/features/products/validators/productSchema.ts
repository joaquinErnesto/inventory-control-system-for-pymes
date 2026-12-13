import Decimal from 'decimal.js'
import { z } from 'zod'
import { UNIT_LABELS, type UnitOfMeasureValue } from '../../../shared/constants/enums'

const UNIT_VALUES = Object.keys(UNIT_LABELS) as [
  UnitOfMeasureValue,
  ...UnitOfMeasureValue[],
]

const PRICE_PATTERN = /^\d+([.,]\d{1,2})?$/

/**
 * Mirrors the backend `ProductCreate` schema (SPEC `FR-PROD-05`). Native form
 * controls produce strings, so ids and thresholds are validated as strings and
 * converted to numbers when building the payload.
 */
export const productSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres.')
    .max(150, 'El nombre no puede superar los 150 caracteres.'),
  category_id: z
    .string()
    .min(1, 'Selecciona una categoría.')
    .refine(
      (value) => /^\d+$/.test(value) && Number.parseInt(value, 10) > 0,
      'Selecciona una categoría.',
    ),
  description: z.string().trim(),
  sku_or_barcode: z
    .string()
    .trim()
    .max(50, 'El SKU no puede superar los 50 caracteres.'),
  unit_of_measure: z.enum(UNIT_VALUES, {
    error: 'Selecciona una unidad de medida.',
  }),
  base_price: z
    .string()
    .trim()
    .min(1, 'Ingresa el precio base.')
    .refine(
      (value) => PRICE_PATTERN.test(value),
      'Usa un número con hasta 2 decimales.',
    )
    .refine((value) => {
      try {
        return new Decimal(value.replace(',', '.')).gt(0)
      } catch {
        return false
      }
    }, 'El precio debe ser mayor que 0.')
    .transform((value) => value.replace(',', '.')),
  min_stock_threshold: z
    .string()
    .trim()
    .min(1, 'Ingresa el mínimo de existencias.')
    .regex(/^\d+$/, 'El mínimo debe ser un número entero mayor o igual a 0.'),
  is_active: z.boolean(),
})

export type ProductFormValues = z.infer<typeof productSchema>
