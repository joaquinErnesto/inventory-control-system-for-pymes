import { cn } from '../../../shared/lib/cn'

type ProductStatusBadgeProps = {
  isActive: boolean | null
}

export function ProductStatusBadge({ isActive }: ProductStatusBadgeProps) {
  const label =
    isActive === true ? 'Activo' : isActive === false ? 'Inactivo' : '—'

  return (
    <span
      className={cn(
        'inline-flex rounded-[4px] px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide',
        isActive === true && 'bg-success/10 text-[#1F5A42]',
        isActive === false && 'bg-muted/10 text-muted',
        isActive === null && 'text-muted',
      )}
    >
      {label}
    </span>
  )
}
