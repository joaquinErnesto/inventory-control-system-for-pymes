import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const HTTP_IMPORT = /from\s+['"][^'"]*(?:shared\/api\/http|axios)['"]/

function productionSources(prefix: string): [string, string][] {
  return Object.entries(sources).filter(
    ([path]) => path.startsWith(prefix) && !path.includes('.test.'),
  )
}

describe('service boundary', () => {
  it('FR-DATA-02: solo los servicios de cada feature llaman a HTTP', () => {
    const callers = productionSources('/src/features/')
      .filter(([, source]) => HTTP_IMPORT.test(source))
      .map(([path]) => path)

    expect(callers).toContain('/src/features/auth/services/authService.ts')
    expect(callers.filter((path) => !path.includes('/services/'))).toEqual([])
  })

  it('FR-DATA-02: componentes y páginas no conocen Axios ni la instancia HTTP', () => {
    const offenders = productionSources('/src/features/')
      .filter(([path]) => /\/(components|pages)\//.test(path))
      .filter(([, source]) => HTTP_IMPORT.test(source))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })
})
