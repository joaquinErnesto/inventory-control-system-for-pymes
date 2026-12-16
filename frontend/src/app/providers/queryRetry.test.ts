import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it } from 'vitest'
import { shouldRetryQuery } from './queryRetry'

function httpError(status: number): AxiosError {
  return new AxiosError(
    'request failed',
    'ERR_BAD_REQUEST',
    undefined,
    undefined,
    {
      status,
      statusText: String(status),
      data: { message: 'error' },
      headers: {},
      config: { headers: new AxiosHeaders() },
    },
  )
}

describe('shouldRetryQuery', () => {
  it('SPEC §5.4: no reintenta un 403', () => {
    expect(shouldRetryQuery(0, httpError(403))).toBe(false)
  })

  it('SPEC §5.4: no reintenta 401, 404, 409 ni 422', () => {
    for (const status of [401, 404, 409, 422]) {
      expect(shouldRetryQuery(0, httpError(status)), String(status)).toBe(false)
    }
  })

  it('SPEC §5.4: reintenta un 500 hasta dos veces', () => {
    expect(shouldRetryQuery(0, httpError(500))).toBe(true)
    expect(shouldRetryQuery(1, httpError(500))).toBe(true)
    expect(shouldRetryQuery(2, httpError(500))).toBe(false)
  })

  it('SPEC §5.4: reintenta un fallo de red hasta dos veces', () => {
    const networkError = new AxiosError('Network Error', 'ERR_NETWORK')

    expect(shouldRetryQuery(0, networkError)).toBe(true)
    expect(shouldRetryQuery(1, networkError)).toBe(true)
    expect(shouldRetryQuery(2, networkError)).toBe(false)
  })
})
