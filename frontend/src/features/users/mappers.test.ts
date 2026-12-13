import { describe, expect, it } from 'vitest'
import { formatDateTime } from '../../shared/lib/dates'
import type { ApiListResponse, PaginationMeta } from '../../shared/types/api'
import { mapUserToForm, mapUsers, roleLabel } from './mappers'
import type { UserDto } from './types'

function pagination(totalItems: number): PaginationMeta {
  return {
    page: 1,
    page_size: 20,
    total_items: totalItems,
    total_pages: totalItems > 0 ? 1 : 0,
    has_next: false,
    has_previous: false,
  }
}

function user(overrides: Partial<UserDto> = {}): UserDto {
  return {
    id: 2,
    username: 'operador',
    role: 'employee',
    created_at: '2026-11-20T09:15:00',
    ...overrides,
  }
}

function listResponse(data: UserDto[]): ApiListResponse<UserDto> {
  return { success: true, data, pagination: pagination(data.length) }
}

describe('mapUsers', () => {
  it('FR-USR-01: proyecta usuario, rol y fecha de creación', () => {
    const page = mapUsers(listResponse([user()]))

    expect(page.items).toEqual([
      {
        id: 2,
        username: 'operador',
        role: 'Empleado',
        roleValue: 'employee',
        createdAt: formatDateTime('2026-11-20T09:15:00'),
      },
    ])
  })

  it('FR-USR-01: no añade ninguna columna de sesión', () => {
    const page = mapUsers(listResponse([user({ role: 'admin' })]))

    expect(Object.keys(page.items[0]).sort()).toEqual([
      'createdAt',
      'id',
      'role',
      'roleValue',
      'username',
    ])
  })
})

describe('roleLabel', () => {
  it('FR-USR-01: traduce los roles y cae en — ante un valor desconocido', () => {
    expect(roleLabel('admin')).toBe('Administrador')
    expect(roleLabel('employee')).toBe('Empleado')
    expect(roleLabel('superadmin')).toBe('—')
  })
})

describe('mapUserToForm', () => {
  it('FR-USR-02: nunca rellena la contraseña al editar', () => {
    expect(mapUserToForm(user())).toEqual({
      username: 'operador',
      role: 'employee',
      password: '',
    })
  })
})
