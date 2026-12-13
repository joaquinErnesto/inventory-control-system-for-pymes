import { z } from 'zod'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Mirrors the backend `CustomerCreate` schema (`FR-CUST-01`): name between 3
 * and 150 characters, optional unique identification number, phone, email and
 * address. The email length follows the `customers.email` column.
 */
export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres.')
    .max(150, 'El nombre no puede superar los 150 caracteres.'),
  identification_number: z
    .string()
    .trim()
    .max(50, 'La identificación no puede superar los 50 caracteres.'),
  phone: z
    .string()
    .trim()
    .max(50, 'El teléfono no puede superar los 50 caracteres.'),
  email: z
    .string()
    .trim()
    .max(100, 'El correo no puede superar los 100 caracteres.')
    .refine(
      (value) => value.length === 0 || EMAIL_PATTERN.test(value),
      'Ingresa un correo electrónico válido.',
    ),
  address: z.string().trim(),
})

export type CustomerFormValues = z.infer<typeof customerSchema>
