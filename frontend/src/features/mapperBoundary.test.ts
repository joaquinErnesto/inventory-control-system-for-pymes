import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function isMapperSource(path: string): boolean {
  return /\/mappers(\.tsx?|\/)/.test(path) && !path.includes('.test.')
}

const FORBIDDEN_IMPORT =
  /from\s+['"](?:react|react-dom|@tanstack\/react-query|axios|[^'"]*\/(?:services|hooks|components|pages|api\/http)(?:\/[^'"]*)?)['"]/

const IMPURE_GLOBAL =
  /\b(?:window|document|localStorage|sessionStorage|fetch|Date\.now|Math\.random)\b/

const mapperSources = Object.keys(sources).filter(isMapperSource)

describe('mapper boundary', () => {
  it('FR-DATA-06: los mappers no dependen de React, del estado ni de HTTP', () => {
    const offenders = mapperSources
      .filter((path) => FORBIDDEN_IMPORT.test(sources[path]))
      .map((path) => path)

    expect(offenders).toEqual([])
  })

  it('FR-DATA-06: los mappers son puros y no leen globals mutables', () => {
    const offenders = mapperSources
      .filter((path) => IMPURE_GLOBAL.test(sources[path]))
      .map((path) => path)

    expect(offenders).toEqual([])
  })

  it('FR-DATA-06: cada mapper tiene su test hermano', () => {
    expect(mapperSources).toContain('/src/features/auth/mappers.ts')

    const untested = mapperSources.filter((path) => {
      const testPath = path.replace(/\.(ts|tsx)$/, '.test.$1')

      return sources[testPath] === undefined
    })

    expect(untested).toEqual([])
  })
})
