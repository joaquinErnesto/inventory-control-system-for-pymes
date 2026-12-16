import { z } from 'zod'
import { PASSWORD_MIN_LENGTH } from '../../../shared/constants/validation'

/**
 * `FR-PROF-02`: mirrors `PUT /users/me/password`. The request sends
 * `current_password` and `new_password`; `confirm` is a UI safeguard and never
 * leaves the dialog. The backend also rejects a new password equal to the
 * current one.
 */
export const ownPasswordSchema = z
  .object({
    current_password: z.string().min(1, 'Escribe tu contraseña actual.'),
    new_password: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `La nueva contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
      ),
    confirm: z.string().min(1, 'Repite la nueva contraseña.'),
  })
  .refine((values) => values.new_password === values.confirm, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirm'],
  })
  .refine((values) => values.new_password !== values.current_password, {
    message: 'La nueva contraseña debe ser distinta de la actual.',
    path: ['new_password'],
  })
