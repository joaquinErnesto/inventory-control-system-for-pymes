import { z } from 'zod'
import { PASSWORD_MIN_LENGTH } from '../constants'

/**
 * `FR-USR-03`: `PUT /users/{id}/password` only receives `{ password }`. The
 * confirmation is a UI safeguard and is never sent.
 */
export const passwordSchema = z
  .object({
    password: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
      ),
    confirm: z.string().min(1, 'Repite la contraseña.'),
  })
  .refine((values) => values.password === values.confirm, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirm'],
  })
