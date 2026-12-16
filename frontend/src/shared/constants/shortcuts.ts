import { can } from '../auth/permissions'
import type { UserRole } from '../auth/types'
import { homePathByRole, paths } from './navigation'

/**
 * `FR-UI-10`: the navigation shortcuts available to each role. The dialog and
 * the keyboard listener both read from this single list so the help matches
 * the keys that actually work.
 */
export type NavigationShortcut = {
  id: string
  key: string
  keys: string
  label: string
  to: string
}

type ShortcutDefinition = {
  key: string
  label: (role: UserRole) => string
  to: (role: UserRole) => string
  allowed: (role: UserRole) => boolean
}

const NAVIGATION_SHORTCUTS: readonly ShortcutDefinition[] = [
  {
    key: 'p',
    label: (role) => (role === 'admin' ? 'Inicio (Panel)' : 'Inicio (Operación)'),
    to: homePathByRole,
    allowed: () => true,
  },
  {
    key: 's',
    label: () => 'Punto de venta',
    to: () => paths.pos,
    allowed: () => true,
  },
  {
    key: 'v',
    label: () => 'Ventas',
    to: () => paths.sales,
    allowed: () => true,
  },
  {
    key: 'l',
    label: () => 'Lotes',
    to: () => paths.batches,
    allowed: () => true,
  },
  {
    key: 'r',
    label: () => 'Reportes',
    to: () => paths.reports,
    allowed: (role) => can(role, 'reports:read'),
  },
  {
    key: 'u',
    label: () => 'Usuarios',
    to: () => paths.users,
    allowed: (role) => can(role, 'users:read'),
  },
]

export function availableNavigationShortcuts(
  role: UserRole,
): NavigationShortcut[] {
  return NAVIGATION_SHORTCUTS.filter((shortcut) => shortcut.allowed(role)).map(
    (shortcut) => ({
      id: shortcut.key,
      key: shortcut.key,
      keys: `g ${shortcut.key}`,
      label: shortcut.label(role),
      to: shortcut.to(role),
    }),
  )
}
