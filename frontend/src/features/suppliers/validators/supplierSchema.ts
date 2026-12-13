import { z } from 'zod'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Mirrors the backend `SupplierCreate` schema (SPEC `FR-SUP-02`): name between
 * 3 and 150 characters, optional contact between 3 and 100 characters, optional
 * phone, email and address, and an `is_active` flag.
 */
export const supplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres.')
    .max(150, 'El nombre no puede superar los 150 caracteres.'),
  contact_person: z
    .string()
    .trim()
    .max(100, 'El contacto no puede superar los 100 caracteres.')
    .refine(
      (value) => value.length === 0 || value.length >= 3,
      'El contacto debe tener al menos 3 caracteres.',
    ),
  phone: z
    .string()
    .trim()
    .max(50, 'El teléfono no puede superar los 50 caracteres.'),
  email: z
    .string()
    .trim()
    .refine(
      (value) => value.length === 0 || EMAIL_PATTERN.test(value),
      'Ingresa un correo electrónico válido.',
    ),
  address: z.string().trim(),
  is_active: z.boolean(),
})

export type SupplierFormValues = z.infer<typeof supplierSchema>
