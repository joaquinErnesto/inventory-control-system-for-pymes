import { z } from 'zod'

/**
 * Mirrors the backend `CategoryCreate` schema: name between 3 and 100
 * characters and an optional description.
 */
export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres.')
    .max(100, 'El nombre no puede superar los 100 caracteres.'),
  description: z.string().trim(),
})

export type CategoryFormValues = z.infer<typeof categorySchema>
