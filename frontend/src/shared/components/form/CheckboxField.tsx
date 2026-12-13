import { forwardRef, useId, type InputHTMLAttributes } from 'react'

type CheckboxFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  description?: string
  error?: string
}

export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(
  function CheckboxField(
    { label, description, error, className, id, ...props },
    ref,
  ) {
    const generatedId = useId()
    const inputId = id ?? generatedId
    const errorId = `${inputId}-error`
    const descriptionId = `${inputId}-description`

    return (
      <div className="space-y-1.5">
        <label htmlFor={inputId} className="flex items-start gap-2.5 text-sm">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            aria-label={label}
            aria-invalid={error ? true : undefined}
            aria-describedby={
              [error ? errorId : null, description ? descriptionId : null]
                .filter(Boolean)
                .join(' ') || undefined
            }
            className={`mt-0.5 h-4 w-4 rounded border-line text-palm accent-palm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30 ${className ?? ''}`}
            {...props}
          />

          <span>
            <span className="block font-medium text-ink">{label}</span>
            {description ? (
              <span
                id={descriptionId}
                className="mt-0.5 block text-xs text-muted"
              >
                {description}
              </span>
            ) : null}
          </span>
        </label>

        {error ? (
          <p id={errorId} role="alert" className="text-xs text-danger">
            {error}
          </p>
        ) : null}
      </div>
    )
  },
)
