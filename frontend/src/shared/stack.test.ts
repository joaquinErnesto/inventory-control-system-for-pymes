import { describe, expect, it } from 'vitest'

/**
 * `FR-UI-08`: the approved stack lives in SPEC §4.1. This guard fails when a
 * source file imports a package outside it, adds a CSS module or introduces a
 * second global stylesheet.
 *
 * It also enforces `FR-UI-01` / `NFR-QUAL-05`: `shared` knows nothing about a
 * feature, and no feature imports another feature.
 */
const APPROVED_PACKAGES = new Set([
  'react',
  'react-dom',
  'react-router',
  '@tanstack/react-query',
  'axios',
  'class-variance-authority',
  'tailwind-merge',
  'date-fns',
  'decimal.js',
  'react-hook-form',
  '@hookform/resolvers',
  'zod',
  'recharts',
])

const sources = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const stylesheets = import.meta.glob('/src/**/*.css')

const IMPORT_PATTERN = /\bfrom\s+['"]([^'"]+)['"]|\bimport\s+['"]([^'"]+)['"]/g

function productionSources(): [string, string][] {
  return Object.entries(sources).filter(
    ([path]) => !path.includes('.test.') && !path.startsWith('/src/test/'),
  )
}

function importSpecifiers(source: string): string[] {
  return [...source.matchAll(IMPORT_PATTERN)]
    .map((match) => match[1] ?? match[2])
    .filter((specifier): specifier is string => Boolean(specifier))
}

function packageName(specifier: string): string {
  if (specifier.startsWith('@')) {
    return specifier.split('/').slice(0, 2).join('/')
  }

  return specifier.split('/')[0]
}

function isInternal(specifier: string): boolean {
  return (
    specifier.startsWith('.') ||
    specifier.startsWith('/') ||
    specifier.startsWith('node:')
  )
}

function resolveImport(fromPath: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) {
    return null
  }

  const base = fromPath.slice(0, fromPath.lastIndexOf('/'))
  const segments = `${base}/${specifier}`.split('/')
  const resolved: string[] = []

  for (const segment of segments) {
    if (segment === '..') {
      resolved.pop()
    } else if (segment !== '.' && segment !== '') {
      resolved.push(segment)
    }
  }

  return `/${resolved.join('/')}`
}

function featureOf(path: string): string | null {
  return /^\/src\/features\/([^/]+)\//.exec(path)?.[1] ?? null
}

describe('approved stack', () => {
  it('FR-UI-08: src solo importa paquetes de la lista aprobada', () => {
    const offenders = productionSources().flatMap(([path, source]) =>
      importSpecifiers(source)
        .filter((specifier) => !isInternal(specifier))
        .map(packageName)
        .filter((dependency) => !APPROVED_PACKAGES.has(dependency))
        .map((dependency) => `${path} -> ${dependency}`),
    )

    expect(offenders).toEqual([])
  })

  it('FR-UI-08: no hay CSS Modules', () => {
    const modules = Object.keys(stylesheets).filter((path) =>
      path.includes('.module.'),
    )

    expect(modules).toEqual([])
  })

  it('FR-UI-08: existe una única hoja de estilos global', () => {
    expect(Object.keys(stylesheets)).toEqual(['/src/shared/styles/base.css'])
  })
})

describe('module boundaries', () => {
  it('FR-UI-01: shared no conoce features y las features no se importan entre sí', () => {
    const offenders: string[] = []

    for (const [path, source] of productionSources()) {
      const importerFeature = featureOf(path)

      for (const specifier of importSpecifiers(source)) {
        const resolved = resolveImport(path, specifier)

        if (!resolved) {
          continue
        }

        if (path.startsWith('/src/shared/') && resolved.startsWith('/src/features/')) {
          offenders.push(`${path} -> ${resolved}`)
          continue
        }

        const importedFeature = featureOf(resolved)

        if (
          importerFeature &&
          importedFeature &&
          importerFeature !== importedFeature
        ) {
          offenders.push(`${path} -> ${resolved}`)
        }
      }
    }

    expect(offenders).toEqual([])
  })
})
