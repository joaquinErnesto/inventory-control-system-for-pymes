import { describe, expect, it } from 'vitest'
import { mapCurrentUser } from './mappers'

describe('mapCurrentUser', () => {
  it('FR-AUTH-01: adapta el usuario del backend al modelo de sesión', () => {
    const user = mapCurrentUser({
      id: 4,
      username: 'employee2',
      role: 'employee',
      created_at: '2026-12-01T09:00:00',
    })

    expect(user).toEqual({
      id: 4,
      username: 'employee2',
      role: 'employee',
    })
  })

  it('FR-DATA-06: es puro, determinista y no muta el DTO', () => {
    const dto = {
      id: 7,
      username: 'admin_user2',
      role: 'admin' as const,
      created_at: '2026-12-01T09:00:00',
    }
    const snapshot = structuredClone(dto)

    const first = mapCurrentUser(dto)
    const second = mapCurrentUser(dto)

    expect(first).toEqual(second)
    expect(first).not.toBe(second)
    expect(dto).toEqual(snapshot)
    expect(first).not.toHaveProperty('created_at')
  })
})
