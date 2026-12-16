import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/useAuth'
import { availableNavigationShortcuts } from '../../constants/shortcuts'
import { Dialog } from '../dialog/Dialog'
import { Icon } from '../ui/Icon'

const PREFIX_TIMEOUT_MS = 1200

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

function hasOpenDialog(): boolean {
  return document.querySelector('[role="dialog"]') !== null
}

/**
 * `FR-UI-10`: global shortcuts for the authenticated shell. The component
 * renders the topbar trigger (`Atajos de teclado`) and the help dialog;
 * sequences are ignored in editable fields, with modifiers or while any
 * dialog is open. Login, POS and receipt layouts never mount it.
 */
export function KeyboardShortcuts() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const pendingPrefixAtRef = useRef<number | null>(null)
  const role = user?.role

  useEffect(() => {
    if (!role) {
      return
    }

    const shortcuts = availableNavigationShortcuts(role)

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) {
        return
      }

      if (event.ctrlKey || event.metaKey || event.altKey) {
        pendingPrefixAtRef.current = null
        return
      }

      if (
        isEditableTarget(event.target) ||
        isEditableTarget(document.activeElement)
      ) {
        pendingPrefixAtRef.current = null
        return
      }

      if (event.key === '?') {
        if (isOpen) {
          event.preventDefault()
          setIsOpen(false)
          return
        }

        if (hasOpenDialog()) {
          return
        }

        event.preventDefault()
        setIsOpen(true)
        return
      }

      if (isOpen || hasOpenDialog() || event.shiftKey) {
        pendingPrefixAtRef.current = null
        return
      }

      const key = event.key.toLowerCase()

      if (key === 'g') {
        event.preventDefault()
        pendingPrefixAtRef.current = Date.now()
        return
      }

      const pendingAt = pendingPrefixAtRef.current

      if (pendingAt === null) {
        return
      }

      pendingPrefixAtRef.current = null

      if (Date.now() - pendingAt > PREFIX_TIMEOUT_MS) {
        return
      }

      const shortcut = shortcuts.find((candidate) => candidate.key === key)

      if (!shortcut) {
        return
      }

      event.preventDefault()
      navigate(shortcut.to)
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, navigate, role])

  if (!user) {
    return null
  }

  const shortcuts = availableNavigationShortcuts(user.role)

  return (
    <>
      <button
        type="button"
        aria-label="Atajos de teclado"
        title="Atajos de teclado"
        className="motion-button flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm/30"
        onClick={() => setIsOpen(true)}
      >
        <Icon name="keyboard" className="text-[18px]" />
      </button>

      {isOpen ? (
        <Dialog
          title="Atajos de teclado"
          description="Pulsa ? para abrir o cerrar esta ayuda. Las secuencias g + tecla navegan a otra sección."
          onClose={() => setIsOpen(false)}
        >
          <ul className="mt-4 divide-y divide-line border-y border-line">
            <li className="flex items-center justify-between gap-4 py-2 text-sm">
              <span className="text-ink">Mostrar u ocultar esta ayuda</span>
              <kbd className="rounded border border-line bg-paper px-2 py-1 font-mono text-xs text-ink">
                ?
              </kbd>
            </li>
            {shortcuts.map((shortcut) => (
              <li
                key={shortcut.id}
                className="flex items-center justify-between gap-4 py-2 text-sm"
              >
                <span className="text-ink">{shortcut.label}</span>
                <kbd className="rounded border border-line bg-paper px-2 py-1 font-mono text-xs text-ink">
                  {shortcut.keys}
                </kbd>
              </li>
            ))}
          </ul>
        </Dialog>
      ) : null}
    </>
  )
}
