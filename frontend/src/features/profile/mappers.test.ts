import { describe, expect, it } from 'vitest'
import { formatDateTime } from '../../shared/lib/dates'
import { mapProfile, roleLabel } from './mappers'
import type { ProfileDto } from './types'

function profile(overrides: Partial<ProfileDto> = {}): ProfileDto {
  return {
    id: 2,
    username: 'employee_test',
    role: 'employee',
    created_at: '2026-11-20T09:15:00',
    ...overrides,
  }
}

describe('mapProfile', () => {
  it('FR-PROF-01: adapta solo los cuatro campos de GET /users/me', () => {
    expect(mapProfile(profile())).toEqual({
      id: 2,
      username: 'employee_test',
      role: 'Empleado',
      createdAt: formatDateTime('2026-11-20T09:15:00'),
    })
  })

  it('FR-PROF-01: no expone campos que la API no devuelve', () => {
    const model = mapProfile(profile())

    expect(Object.keys(model).sort()).toEqual([
      'createdAt',
      'id',
      'role',
      'username',
    ])
  })

  it('FR-DATA-06: es puro y no muta el DTO', () => {
    const dto = profile()
    const snapshot = structuredClone(dto)

    const first = mapProfile(dto)
    const second = mapProfile(dto)

    expect(first).toEqual(second)
    expect(first).not.toBe(second)
    expect(dto).toEqual(snapshot)
  })
})

describe('roleLabel', () => {
  it('FR-PROF-01: traduce los roles y cae en — ante un valor desconocido', () => {
    expect(roleLabel('admin')).toBe('Administrador')
    expect(roleLabel('employee')).toBe('Empleado')
    expect(roleLabel('superadmin')).toBe('—')
  })
})
