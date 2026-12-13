import { z } from 'zod'
import { EXPIRING_DAYS_MAX, EXPIRING_DAYS_MIN } from '../constants'

/**
 * `FR-REP-03`: `GET /reports/expiring-soon?days=` only accepts 1–365. The
 * input is a string because it comes from a native control.
 */
export const expiringDaysSchema = z
  .string()
  .trim()
  .min(1, 'Indica la cantidad de días.')
  .regex(/^\d+$/, 'Usa un número entero de días.')
  .refine(
    (value) => {
      const days = Number.parseInt(value, 10)

      return days >= EXPIRING_DAYS_MIN && days <= EXPIRING_DAYS_MAX
    },
    `Los días deben estar entre ${EXPIRING_DAYS_MIN} y ${EXPIRING_DAYS_MAX}.`,
  )
