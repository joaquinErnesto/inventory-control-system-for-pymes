import { z } from 'zod'

/**
 * `FR-REP-04`: `start_date` and `end_date` are mandatory and the backend
 * rejects a reversed range, so the form validates both before sending.
 */
export const performanceRangeSchema = z
  .object({
    start_date: z.string().min(1, 'Selecciona la fecha inicial.'),
    end_date: z.string().min(1, 'Selecciona la fecha final.'),
  })
  .refine((values) => values.start_date <= values.end_date, {
    message: 'La fecha final no puede ser anterior a la inicial.',
    path: ['end_date'],
  })
