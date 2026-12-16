import { expect, test, type Page } from '@playwright/test'
import { ADMIN } from './fixtures/api'
import { loginAs } from './fixtures/login'

const VIEWPORT = { width: 1024, height: 768 }

/**
 * `SA-12`: at the 1024 px breakpoint nothing may push the document sideways.
 * Tables are allowed to scroll inside their own wrapper; the page is not.
 */
async function expectNoHorizontalOverflow(
  page: Page,
  screen: string,
): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))

  expect(
    metrics.scrollWidth - metrics.clientWidth,
    `${screen} must not overflow horizontally at ${VIEWPORT.width}px`,
  ).toBeLessThanOrEqual(1)
}

test.use({ viewport: VIEWPORT })

test.describe('SA-12: responsive a 1024 px', () => {
  test('SA-12: el inicio de sesión cabe sin desbordar', async ({ page }) => {
    await page.goto('/login')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Iniciar sesión' }),
    ).toBeVisible()
    await expect(page.getByLabel('Usuario')).toBeVisible()
    await expectNoHorizontalOverflow(page, 'login')
  })

  test('SA-12: la lista de productos cabe sin desbordar', async ({ page }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/products')

    await expect(
      page.getByRole('table', { name: 'Catálogo de productos' }),
    ).toBeVisible()
    await expectNoHorizontalOverflow(page, 'products list')
  })

  test('SA-12: el formulario de producto cabe sin desbordar', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/products/new')

    await expect(
      page.getByRole('heading', { name: 'Nuevo producto' }),
    ).toBeVisible()
    await expect(page.getByLabel('Nombre')).toBeVisible()
    await expectNoHorizontalOverflow(page, 'product form')
  })

  test('SA-12: el POS usa dos columnas a 1024 y una sola por debajo', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/pos')

    await expect(page.getByLabel('Buscar productos')).toBeVisible()
    await expect(
      page.getByRole('complementary', { name: 'Venta actual' }),
    ).toBeVisible()
    await expectNoHorizontalOverflow(page, 'pos')

    await page.setViewportSize({ width: 900, height: 768 })

    await expect(
      page.getByRole('complementary', { name: 'Venta actual' }),
    ).toBeHidden()
    await expectNoHorizontalOverflow(page, 'pos below 1024')
  })
})
