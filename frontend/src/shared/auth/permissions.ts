import type { UserRole } from './types'

export type Permission =
  | 'dashboard:admin'
  | 'dashboard:employee'
  | 'catalogs:write'
  | 'inventory:receive'
  | 'inventory:delete'
  | 'reports:read'
  | 'users:read'

const PERMISSION_ROLES: Record<Permission, readonly UserRole[]> = {
  'dashboard:admin': ['admin'],
  'dashboard:employee': ['employee'],
  'catalogs:write': ['admin'],
  'inventory:receive': ['admin'],
  'inventory:delete': ['admin'],
  'reports:read': ['admin'],
  'users:read': ['admin'],
}

export function can(role: UserRole, permission: Permission): boolean {
  return PERMISSION_ROLES[permission].includes(role)
}
