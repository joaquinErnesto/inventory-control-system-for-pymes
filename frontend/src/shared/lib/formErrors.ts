import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import type { ApiError } from '../api/errors'

type FormErrorSetters<T extends FieldValues> = Pick<
  UseFormReturn<T>,
  'setError' | 'setFocus'
>

export function mapApiErrorToForm<T extends FieldValues>(
  error: ApiError,
  form: FormErrorSetters<T>,
  fieldOrder: readonly Path<T>[] = [],
): Path<T> | null {
  const entries = Object.entries(error.fields) as Array<[Path<T>, string]>

  if (entries.length === 0) {
    return null
  }

  for (const [field, message] of entries) {
    form.setError(field, { type: 'server', message })
  }

  const firstInvalid =
    fieldOrder.find((field) => error.fields[String(field)] !== undefined) ??
    entries[0][0]

  form.setFocus(firstInvalid)

  return firstInvalid
}
