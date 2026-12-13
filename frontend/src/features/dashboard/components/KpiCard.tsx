import { Icon } from '../../../shared/components/ui/Icon'

type KpiCardProps = {
  label: string
  value: string
  icon: string
  hint: string
}

export function KpiCard({ label, value, icon, hint }: KpiCardProps) {
  return (
    <article className="rounded-[8px] border border-line bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
          {label}
        </span>
        <Icon name={icon} className="text-lg text-palm" />
      </div>
      <p className="mt-3 font-mono text-2xl font-bold tracking-tight text-ink">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </article>
  )
}
