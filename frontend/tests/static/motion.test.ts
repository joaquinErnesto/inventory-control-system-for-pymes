import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * `FR-UI-09`: the motion system lives in shared CSS, uses short animations
 * (150–250 ms), respects `prefers-reduced-motion` and never adds an animation
 * library. The tests also check that the shared components actually use the
 * motion classes.
 */

const FRONTEND_DIR = process.cwd()
const SRC_DIR = resolve(FRONTEND_DIR, 'src')
const BASE_CSS = readFileSync(
  resolve(SRC_DIR, 'shared', 'styles', 'base.css'),
  'utf8',
)
const PACKAGE_JSON = JSON.parse(
  readFileSync(resolve(FRONTEND_DIR, 'package.json'), 'utf8'),
) as {
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

const REDUCED_MOTION = '@media (prefers-reduced-motion: reduce)'

function walk(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(directory, entry.name)

    if (entry.isDirectory()) {
      return walk(fullPath)
    }

    return /\.(?:ts|tsx|css)$/.test(entry.name) ? [fullPath] : []
  })
}

const SOURCE_FILES = walk(SRC_DIR)

function readSource(relativePath: string): string {
  return readFileSync(resolve(SRC_DIR, relativePath), 'utf8')
}

describe('FR-UI-09: shared motion system', () => {
  it('FR-UI-09: defines route, dialog and button motion in shared CSS with 150–250 ms durations', () => {
    const [animatedCss, reducedCss] = BASE_CSS.split(REDUCED_MOTION)

    expect(reducedCss, 'FR-UI-09: reduced-motion media query exists').toBeDefined()

    for (const className of [
      '.motion-route',
      '.motion-dialog',
      '.motion-backdrop',
      '.motion-button',
    ]) {
      expect(animatedCss).toContain(className)
    }

    for (const keyframe of [
      '@keyframes motion-route-in',
      '@keyframes motion-dialog-in',
      '@keyframes motion-fade-in',
    ]) {
      expect(animatedCss).toContain(keyframe)
    }

    const durations = [...animatedCss.matchAll(/(\d+(?:\.\d+)?)ms/g)].map(
      (match) => Number(match[1]),
    )

    expect(durations.length).toBeGreaterThanOrEqual(8)
    for (const duration of durations) {
      expect(duration).toBeGreaterThanOrEqual(150)
      expect(duration).toBeLessThanOrEqual(250)
    }
  })

  it('FR-UI-09: prefers-reduced-motion disables non-essential motion', () => {
    const reducedCss = BASE_CSS.split(REDUCED_MOTION)[1] ?? ''

    expect(reducedCss).toContain('animation: none !important')
    expect(reducedCss).toContain('transition-duration: 0.01ms !important')
    expect(reducedCss).toContain('transform: none !important')
  })

  it('FR-UI-09: shared components use the shared motion classes', () => {
    expect(readSource('layouts/AppLayout.tsx')).toContain('<RouteTransition>')
    expect(readSource('shared/components/motion/RouteTransition.tsx')).toContain(
      'motion-route',
    )
    expect(readSource('shared/components/dialog/Dialog.tsx')).toContain(
      'motion-dialog',
    )
    expect(readSource('shared/components/dialog/Dialog.tsx')).toContain(
      'motion-backdrop',
    )
    expect(readSource('shared/components/ui/buttonStyles.ts')).toContain(
      'motion-button',
    )
  })

  it('FR-UI-09: no animation libraries are installed or imported', () => {
    const declared = {
      ...PACKAGE_JSON.dependencies,
      ...PACKAGE_JSON.devDependencies,
    }

    for (const forbidden of [
      'framer-motion',
      'motion',
      'gsap',
      'react-spring',
      '@react-spring/web',
      'lottie-react',
      'animate.css',
      'aos',
    ]) {
      expect(declared[forbidden]).toBeUndefined()
    }

    const importPattern =
      /from\s+['"](?:framer-motion|motion|gsap|react-spring|@react-spring\/web|lottie-react|animate\.css|aos)['"]/

    const offenders = SOURCE_FILES.filter((file) =>
      importPattern.test(readFileSync(file, 'utf8')),
    )

    expect(offenders).toEqual([])
  })
})
