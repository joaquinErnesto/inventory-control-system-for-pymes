import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../ui/Icon'
import { AppNavigation } from './AppNavigation'

export function MobileMenu() {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    closeRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') {
        return
      }

      setOpen(false)
      triggerRef.current?.focus()
    }

    document.addEventListener('keydown', handleKeyDown)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  function close() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Abrir menú"
        aria-expanded={open}
        aria-controls={panelId}
        className="flex h-9 w-9 items-center justify-center rounded text-muted transition-colors hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" className="text-[22px]" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-ink/40" onClick={close} />
          <div
            id={panelId}
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            className="relative flex h-full w-[240px] flex-col border-r border-[#1E5B4B]/60 bg-palm-dark text-paper shadow-xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#1E5B4B]/50 p-4">
              <div className="flex min-w-0 items-center gap-2">
                <Icon name="inventory_2" className="text-xl shrink-0 text-[#97d3be]" />
                <p className="truncate text-sm font-bold tracking-tight">Baracoa Inventario</p>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Cerrar menú"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-paper/80 transition-colors hover:bg-palm/60 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#97d3be]/40"
                onClick={close}
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>
            <AppNavigation onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  )
}
