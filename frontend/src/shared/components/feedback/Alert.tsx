import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

type AlertVariant = 'error' | 'info'

type AlertProps = {
  children: ReactNode
  variant?: AlertVariant
}

const VARIANT_CLASSES: Record<AlertVariant, string> = {
  error: 'border-danger/30 bg-danger/10 text-danger',
  info: 'border-palm/20 bg-palm/10 text-palm-dark',
}

export function Alert({ children, variant = 'error' }: AlertProps) {
  return (
    <div
      role="alert"
      className={cn('rounded-[6px] border px-3 py-2.5 text-sm', VARIANT_CLASSES[variant])}
    >
      {children}
    </div>
  )
}
