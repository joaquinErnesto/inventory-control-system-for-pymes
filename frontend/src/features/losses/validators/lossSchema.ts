import { z } from 'zod'
import { LOSS_NOTES_MAX_LENGTH, isLossReason } from '../constants'

export const INTEGER_INPUT_PATTERN = /^\d+$/

/**
 * `FR-LOSS-03` + `FR-LOSS-04`: mirrors `LossLogCreate` with the quantity as a
 * positive integer. The stock cap is validated in the form because it depends
 * on the selected batch; the backend validates it again.
 */
export const lossSchema = z.object({
  batch_id: z
    .string()
    .min(1, 'Selecciona un lote.')
    .refine(
      (value) =>
        INTEGER_INPUT_PATTERN.test(value) && Number.parseInt(value, 10) > 0,
      'Selecciona un lote.',
    ),
  quantity_lost: z
    .string()
    .trim()
    .min(1, 'Ingresa la cantidad perdida.')
    .regex(INTEGER_INPUT_PATTERN, 'La cantidad debe ser un número entero.')
    .refine(
      (value) => Number.parseInt(value, 10) > 0,
      'La cantidad debe ser mayor que 0.',
    ),
  reason: z
    .string()
    .min(1, 'Selecciona el motivo.')
    .refine(isLossReason, 'Selecciona un motivo válido.'),
  notes: z
    .string()
    .trim()
    .max(
      LOSS_NOTES_MAX_LENGTH,
      `Las notas no pueden superar los ${LOSS_NOTES_MAX_LENGTH} caracteres.`,
    ),
})
