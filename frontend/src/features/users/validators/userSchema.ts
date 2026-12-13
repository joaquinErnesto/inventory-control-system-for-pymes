import { z } from 'zod'
import {
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  isUserRole,
} from '../constants'

const usernameField = z
  .string()
  .trim()
  .min(
    USERNAME_MIN_LENGTH,
    `El usuario debe tener al menos ${USERNAME_MIN_LENGTH} caracteres.`,
  )
  .max(
    USERNAME_MAX_LENGTH,
    `El usuario no puede superar los ${USERNAME_MAX_LENGTH} caracteres.`,
  )

const roleField = z
  .string()
  .min(1, 'Selecciona un rol.')
  .refine(isUserRole, 'Selecciona un rol válido.')

/**
 * `FR-USR-02`: mirrors `UserCreate` (username 3–50, password ≥ 8, role
 * admin/employee) and `UserUpdate` (no password in the payload). The factory
 * keeps one form type for both modes: the password is validated only when the
 * account is being created.
 */
export function userFormSchema(mode: 'create' | 'edit') {
  return z.object({
    username: usernameField,
    role: roleField,
    password:
      mode === 'create'
        ? z
            .string()
            .min(
              PASSWORD_MIN_LENGTH,
              `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
            )
        : z.string(),
  })
}
