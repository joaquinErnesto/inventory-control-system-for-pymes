import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react'
import { Icon } from '../ui/Icon'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

type DialogProps = {
  title: string
  description?: ReactNode
  children: ReactNode
  onClose: () => void
  isPending?: boolean
  initialFocusRef?: RefObject<HTMLElement | null>
  closeLabel?: string
}

export function Dialog({
  title,
  description,
  children,
  onClose,
  isPending = false,
  initialFocusRef,
  closeLabel = 'Cerrar',
}: DialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const isPendingRef = useRef(isPending)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    isPendingRef.current = isPending
  }, [isPending])

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const dialog = dialogRef.current

    function focusableItems(): HTMLElement[] {
      return Array.from(
        dialog?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [],
      )
    }

    const initialTarget =
      initialFocusRef?.current ?? focusableItems()[0] ?? null

    initialTarget?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()

        if (!isPendingRef.current) {
          onCloseRef.current()
        }

        return
      }

      if (event.key !== 'Tab') {
        return
      }

      const items = focusableItems()

      if (items.length === 0) {
        event.preventDefault()
        return
      }

      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const isInside = dialog?.contains(active ?? null) ?? false

      if (event.shiftKey) {
        if (!isInside || active === first) {
          event.preventDefault()
          last.focus()
        }

        return
      }

      if (!isInside || active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [initialFocusRef])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-ink/40 motion-backdrop"
        onClick={() => {
          if (!isPending) {
            onClose()
          }
        }}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="relative max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-[8px] border border-line bg-surface p-5 shadow-xl motion-dialog"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold text-ink">
            {title}
          </h2>
          <button
            type="button"
            aria-label={closeLabel}
            disabled={isPending}
            className="-mr-1 flex h-8 w-8 items-center justify-center rounded text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-60"
            onClick={onClose}
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        {description ? (
          <div id={descriptionId} className="mt-2 text-sm text-muted">
            {description}
          </div>
        ) : null}

        {children}
      </div>
    </div>
  )
}
