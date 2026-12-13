import { describe, expect, it } from 'vitest'
import { clearToken, getToken, setToken } from './tokenStorage'

describe('tokenStorage', () => {
  it('FR-AUTH-01: guarda el token de acceso bajo la clave baracoa.token', () => {
    setToken('access-token-value')

    expect(window.localStorage.getItem('baracoa.token')).toBe('access-token-value')
  })

  it('FR-AUTH-01: lee el token guardado', () => {
    setToken('access-token-value')

    expect(getToken()).toBe('access-token-value')
  })

  it('FR-AUTH-01: elimina el token guardado', () => {
    setToken('access-token-value')
    clearToken()

    expect(getToken()).toBeNull()
  })
})
