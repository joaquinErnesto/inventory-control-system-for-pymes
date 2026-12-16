import { expect, test } from '@playwright/test'
import { ADMIN } from './fixtures/api'
import { loginAs } from './fixtures/login'

const LISTS = [
  { name: 'productos', path: '/products', caption: 'Catálogo de productos' },
  {
    name: 'categorías',
    path: '/categories',
    caption: 'Catálogo de categorías',
  },
  {
    name: 'proveedores',
    path: '/suppliers',
    caption: 'Directorio de proveedores',
  },
  { name: 'clientes', path: '/customers', caption: 'Directorio de clientes' },
  {
    name: 'movimientos',
    path: '/inventory/movements',
    caption: 'Movimientos de inventario',
  },
] as const

/** `SA-05`: the shared table contract on the catalogue and movement lists. */
for (const list of LISTS) {
  test(`SA-05: ${list.name} muestra conteo real, orden y paginación`, async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(list.path)

    const table = page.getByRole('table', { name: list.caption })

    await expect(table).toBeVisible()
    await expect(table).toHaveAttribute('aria-busy', 'false')
    await expect(
      page.getByText(/Mostrando \d+–\d+ de \d+/),
    ).toBeVisible()

    // Exactly one column is sorted initially and clicking it flips the order.
    const sorted = table.locator(
      'th[aria-sort="ascending"], th[aria-sort="descending"]',
    )

    await expect(sorted).toHaveCount(1)

    const initialOrder = await sorted.getAttribute('aria-sort')
    const sortButton = sorted.getByRole('button')
    const header = (await sortButton.locator('span').first().innerText()).trim()

    expect(header.length).toBeGreaterThan(0)

    await sortButton.click()

    await expect(sorted).toHaveAttribute(
      'aria-sort',
      initialOrder === 'ascending' ? 'descending' : 'ascending',
    )
  })
}

test.describe('SA-05: estados de la tabla', () => {
  test('SA-05: la tabla muestra el esqueleto de carga y luego los datos', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)

    await page.route(/\/api\/v1\/products\/\?/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800))
      await route.continue()
    })

    await page.goto('/products')

    const table = page.getByRole('table', { name: 'Catálogo de productos' })

    await expect(table).toHaveAttribute('aria-busy', 'true')
    await expect(table.locator('tbody tr')).toHaveCount(6)
    await expect(table).toHaveAttribute('aria-busy', 'false')
    await expect(
      page.getByText(/Mostrando \d+–\d+ de \d+/),
    ).toBeVisible()
  })

  test('SA-05: un error 500 muestra el mensaje traducido y Reintentar', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)

    await page.route(/\/api\/v1\/products\/\?/, async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*' },
        body: JSON.stringify({
          success: false,
          message: 'Internal server error.',
        }),
      })
    })

    await page.goto('/products')

    await expect(
      page.getByRole('alert').filter({
        hasText: 'Ocurrió un error en el servidor. Inténtalo de nuevo.',
      }),
    ).toBeVisible({ timeout: 10_000 })
    await expect(
      page.getByRole('button', { name: 'Reintentar' }),
    ).toBeVisible()
  })
})
