import { cn } from '../../lib/cn'

type IconProps = {
  name: string
  className?: string
}

export function Icon({ name, className }: IconProps) {
  return (
    <span aria-hidden="true" className={cn('material-symbols-outlined select-none', className)}>
      {name}
    </span>
  )
}
