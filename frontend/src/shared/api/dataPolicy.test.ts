import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function productionSources(prefix = '/src/'): [string, string][] {
  return Object.entries(sources).filter(
    ([path]) =>
      path.startsWith(prefix) &&
      !path.includes('.test.') &&
      !path.startsWith('/src/test/'),
  )
}

const FETCH_CALL = /\bfetch\s*\(/
const XML_HTTP_REQUEST = /\bXMLHttpRequest\b/
const ABSOLUTE_URL = /['"`]https?:\/\//
const USE_EFFECT = /\buseEffect\s*\(/
const SERVICE_IMPORT = /from\s+['"][^'"]*\/(?:services|api\/http)(?:\/|['"])/

describe('data policy', () => {
  it('FR-DATA-07: no usa fetch ni XMLHttpRequest', () => {
    const offenders = productionSources()
      .filter(([, source]) => FETCH_CALL.test(source) || XML_HTTP_REQUEST.test(source))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })

  it('FR-DATA-07: no contiene URLs absolutas escritas a mano', () => {
    const offenders = productionSources()
      .filter(([, source]) => ABSOLUTE_URL.test(source))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })

  it('FR-DATA-07: los efectos no cargan datos de servicios ni de HTTP', () => {
    const offenders = productionSources()
      .filter(([, source]) => USE_EFFECT.test(source) && SERVICE_IMPORT.test(source))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })

  it('FR-DATA-07: las páginas no usan useEffect', () => {
    const offenders = productionSources('/src/features/')
      .filter(([path]) => /\/pages\//.test(path) && USE_EFFECT.test(sources[path]))
      .map(([path]) => path)

    expect(offenders).toEqual([])
  })
})
