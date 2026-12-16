import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * `SA-04`: a `src/` audit for invented domain data. The suite walks the
 * application sources (tests and fixtures excluded, since factories belong in
 * `src/test/` and `e2e/fixtures/`) and rejects literals that would only exist
 * if somebody made up domain data or a second money formatter.
 */

const SRC_DIR = resolve(process.cwd(), 'src')

const MONEY_MODULE = ['shared', 'lib', 'money.ts'].join(sep)

function walk(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(directory, entry.name)

    if (entry.isDirectory()) {
      return entry.name === 'test' ? [] : walk(fullPath)
    }

    if (!/\.(?:ts|tsx)$/.test(entry.name)) {
      return []
    }

    if (/\.(?:test|spec)\.tsx?$/.test(entry.name)) {
      return []
    }

    return [fullPath]
  })
}

const SOURCE_FILES = walk(SRC_DIR)

type Offender = {
  file: string
  line: number
  text: string
}

function findOffenders(
  pattern: RegExp,
  isAllowed: (relativePath: string) => boolean = () => false,
): Offender[] {
  return SOURCE_FILES.flatMap((file) => {
    const relativePath = file.slice(SRC_DIR.length + 1)

    if (isAllowed(relativePath)) {
      return []
    }

    return readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .flatMap((text, index) =>
        pattern.test(text)
          ? [{ file: relativePath, line: index + 1, text: text.trim() }]
          : [],
      )
  })
}

function expectNone(offenders: Offender[]): void {
  expect(
    offenders.map(
      (offender) => `${offender.file}:${offender.line} ${offender.text}`,
    ),
    'SA-04: src must not contain invented domain data',
  ).toEqual([])
}

describe('SA-04: zero fake data in src', () => {
  it('SA-04: no currency formatter outside shared/lib/money.ts', () => {
    expectNone(
      findOffenders(
        /style:\s*['"]currency['"]/,
        (relativePath) => relativePath === MONEY_MODULE,
      ),
    )
  })

  it('SA-04: no monetary literal with a currency code', () => {
    expectNone(
      findOffenders(/\b\d[\d.,]*\s*(?:CUP|USD|MXN|EUR)\b/),
    )
  })

  it('SA-04: no sample or domain arrays', () => {
    expectNone(
      findOffenders(
        /(?:const|let|var)\s+(?:PRODUCTS|SALES|CUSTOMERS|SUPPLIERS|LOSSES|BATCHES|MOVEMENTS|CATEGORIES|USERS)\s*(?::[^=\n]+)?=\s*\[/,
      ),
    )
    expectNone(
      findOffenders(
        /(?:const|let|var)\s+(?:MOCK|SAMPLE|FAKE|DEMO)[A-Z_]*\s*(?::[^=\n]+)?=\s*\[/,
      ),
    )
  })

  it('SA-04: no hardcoded backend URL in application code', () => {
    expectNone(findOffenders(/(?:https?:\/\/)(?:localhost|127\.0\.0\.1)/))
  })
})
