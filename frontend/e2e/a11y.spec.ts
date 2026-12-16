import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { ADMIN } from './fixtures/api'
import { loginAs } from './fixtures/login'

/**
 * `SA-13` + `NFR-A11Y-01`: axe must report no critical or serious violations
 * on the five key screens (login, list, form, POS and reports), and the login
 * flow must work with the keyboard only.
 */

type Screen = {
  name: string
  path: string
  heading: string
  authenticated: boolean
}

const SCREENS: readonly Screen[] = [
  {
    name: 'login',
    path: '/login',
    heading: 'Iniciar sesión',
    authenticated: false,
  },
  {
    name: 'lista de productos',
    path: '/products',
    heading: 'Productos',
    authenticated: true,
  },
  {
    name: 'formulario de producto',
    path: '/products/new',
    heading: 'Nuevo producto',
    authenticated: true,
  },
  {
    name: 'punto de venta',
    path: '/pos',
    heading: 'Punto de venta',
    authenticated: true,
  },
  {
    name: 'reportes',
    path: '/reports',
    heading: 'Reportes',
    authenticated: true,
  },
]

async function openScreen(page: Page, screen: Screen): Promise<void> {
  if (screen.authenticated) {
    await loginAs(page, ADMIN, /\/panel$/)
  }

  await page.goto(screen.path)
  await expect(page.getByRole('heading', { name: screen.heading })).toBeVisible()
}

for (const screen of SCREENS) {
  test(`SA-13: ${screen.name} has no critical or serious axe violations`, async ({
    page,
  }) => {
    await openScreen(page, screen)

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()

    const blocking = results.violations.filter(
      (violation) =>
        violation.impact === 'critical' || violation.impact === 'serious',
    )

    expect(
      blocking.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target),
      })),
    ).toEqual([])
  })
}

test('SA-13: the login form is operable with the keyboard only', async ({
  page,
}) => {
  await page.goto('/login')

  const username = page.getByLabel('Usuario')
  const password = page.getByLabel('Contraseña', { exact: true })

  await username.focus()
  await page.keyboard.type(ADMIN.username)
  await page.keyboard.press('Tab')

  await expect(password).toBeFocused()

  await page.keyboard.type(ADMIN.password)
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL(/\/panel$/)
})
