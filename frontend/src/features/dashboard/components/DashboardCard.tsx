import type { ReactNode } from 'react'
import { requestErrorMessage } from '../../../shared/api/errors'
import { Alert } from '../../../shared/components/feedback/Alert'
import { Button } from '../../../shared/components/ui/Button'
import { Icon } from '../../../shared/components/ui/Icon'
import { cn } from '../../../shared/lib/cn'

type DashboardCardProps = {
  title: string
  icon: string
  isLoading: boolean
  isError: boolean
  error?: unknown
  onRetry: () => void
  isEmpty: boolean
  emptyMessage: string
  children: ReactNode
  className?: string
}

function LoadingRows() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div key={row} className="h-10 animate-pulse rounded-[4px] bg-paper" />
      ))}
    </div>
  )
}

export function DashboardCard({
  title,
  icon,
  isLoading,
  isError,
  error,
  onRetry,
  isEmpty,
  emptyMessage,
  children,
  className,
}: DashboardCardProps) {
  return (
    <section
      aria-busy={isLoading}
      className={cn(
        'overflow-hidden rounded-[8px] border border-line bg-surface',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line bg-paper px-4 py-3">
        <div className="flex items-center gap-2">
          <Icon name={icon} className="text-lg text-palm" />
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
        </div>
        {isError ? (
          <Button
            variant="ghost"
            className="h-auto px-0 text-xs text-palm"
            onClick={onRetry}
          >
            Reintentar
          </Button>
        ) : null}
      </div>

      <div className="p-4">
        {isLoading ? <LoadingRows /> : null}

        {isError ? <Alert>{requestErrorMessage(error)}</Alert> : null}

        {!isLoading && !isError && isEmpty ? (
          <p className="py-4 text-sm text-muted">{emptyMessage}</p>
        ) : null}

        {!isLoading && !isError && !isEmpty ? children : null}
      </div>
    </section>
  )
}
