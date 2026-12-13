import { describe, expect, it } from 'vitest'
import { can } from './permissions'

describe('permissions', () => {
  it('FR-SHELL-02: el admin puede escribir catálogos, recibir inventario y ver reportes y usuarios', () => {
    expect(can('admin', 'catalogs:write')).toBe(true)
    expect(can('admin', 'inventory:receive')).toBe(true)
    expect(can('admin', 'inventory:delete')).toBe(true)
    expect(can('admin', 'reports:read')).toBe(true)
    expect(can('admin', 'users:read')).toBe(true)
  })

  it('FR-SHELL-02: el empleado no puede escribir catálogos, recibir inventario ni ver reportes o usuarios', () => {
    expect(can('employee', 'catalogs:write')).toBe(false)
    expect(can('employee', 'inventory:receive')).toBe(false)
    expect(can('employee', 'inventory:delete')).toBe(false)
    expect(can('employee', 'reports:read')).toBe(false)
    expect(can('employee', 'users:read')).toBe(false)
  })

  it('FR-SHELL-02: cada rol accede solo a su panel', () => {
    expect(can('admin', 'dashboard:admin')).toBe(true)
    expect(can('admin', 'dashboard:employee')).toBe(false)
    expect(can('employee', 'dashboard:employee')).toBe(true)
    expect(can('employee', 'dashboard:admin')).toBe(false)
  })
})
