import { cn } from '../../../shared/lib/cn'

type SupplierStatusBadgeProps = {
  isActive: boolean
}

export function SupplierStatusBadge({ isActive }: SupplierStatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex rounded-[4px] px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide',
        isActive ? 'bg-success/10 text-[#1F5A42]' : 'bg-muted/10 text-muted',
      )}
    >
      {isActive ? 'Activo' : 'Inactivo'}
    </span>
  )
}
