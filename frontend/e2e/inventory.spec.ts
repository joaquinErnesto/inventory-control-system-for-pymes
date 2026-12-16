import { format } from 'date-fns'
import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  ADMIN,
  apiLogin,
  createLoss,
  searchProducts,
  type ProductRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const stamp = Date.now()
const batchNumber = `SA09-${stamp}`
const expiration = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10)

let token = ''
let product: ProductRecord

function detailValue(page: Page, label: string): Locator {
  return page
    .locator('dt', { hasText: new RegExp(`^${label}$`) })
    .locator('..')
    .locator('dd')
}

test.describe.configure({ mode: 'serial' })

test.describe('SA-09: recepción y auditoría', () => {
  test.beforeAll(async ({ request }) => {
    token = await apiLogin(request, ADMIN)
    product = (await searchProducts(request, token, 'Coca-Cola'))[0]

    if (!product) {
      throw new Error('The test database has no Coca-Cola product for receiving.')
    }
  })

  test('SA-09: recibir un lote crea stock y la auditoría muestra el saldo', async ({
    page,
    request,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/inventory/receive')

    await page.getByLabel('Buscar producto').fill(product.name)
    await page.getByRole('button', { name: `Seleccionar ${product.name}` }).click()

    await page.getByLabel('Número de lote').fill(batchNumber)
    await page.getByLabel('Cantidad inicial').fill('12')
    await page.getByLabel('Costo unitario (CUP)').fill('0.80')
    await page.getByLabel('Precio de venta (CUP)').fill('1.50')
    await page.getByLabel('Fecha de vencimiento').fill(expiration)

    await page.getByRole('button', { name: 'Registrar entrada' }).click()

    await expect(page).toHaveURL(/\/inventory\/batches\/\d+$/)

    const batchId = Number.parseInt(
      new URL(page.url()).pathname.split('/').at(-1) ?? '',
      10,
    )

    expect(Number.isInteger(batchId)).toBe(true)

    await expect(
      page.getByRole('heading', { level: 1, name: `Lote ${batchNumber}` }),
    ).toBeVisible()
    await expect(detailValue(page, 'Cantidad inicial')).toHaveText('12')
    await expect(detailValue(page, 'Disponible')).toHaveText('12')

    const auditTable = page.getByRole('table', {
      name: `Auditoría del lote ${batchNumber}`,
    })

    await expect(auditTable).toBeVisible()

    const openingRow = auditTable.locator('tbody tr').first()

    await expect(openingRow.getByRole('cell').nth(1)).toHaveText('Entrada')
    await expect(openingRow.getByRole('cell').nth(2)).toHaveText('+12')
    await expect(openingRow.getByRole('cell').nth(4)).toHaveText('12')

    // A real loss through the API adds a second movement to the trail.
    await createLoss(request, token, {
      batch_id: batchId,
      quantity_lost: 2,
      reason: 'Damaged',
      notes: 'Movement created by the SA-09 E2E suite.',
    })

    await page.reload()

    await expect(detailValue(page, 'Disponible')).toHaveText('10')

    const rows = auditTable.locator('tbody tr')

    await expect(rows).toHaveCount(2)

    const lossRow = rows.last()

    await expect(lossRow.getByRole('cell').nth(1)).toHaveText('Pérdida')
    await expect(lossRow.getByRole('cell').nth(2)).toHaveText('-2')
    await expect(lossRow.getByRole('cell').nth(4)).toHaveText('10')
  })

  test('SA-09: el reporte de auditoría muestra el mismo saldo corrido', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/reports/batch-audit')

    const pickerRow = page.getByRole('row').filter({ hasText: batchNumber })

    await expect(pickerRow).toBeVisible()
    await pickerRow
      .getByRole('link', { name: `Ver auditoría del lote ${batchNumber}` })
      .click()

    await expect(page).toHaveURL(/\/reports\/batch-audit\/\d+$/)
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: `Auditoría del lote ${batchNumber}`,
      }),
    ).toBeVisible()
    await expect(detailValue(page, 'Disponible')).toHaveText('10')

    const table = page.getByRole('table', {
      name: `Auditoría del lote ${batchNumber}`,
    })
    const rows = table.locator('tbody tr')

    await expect(rows).toHaveCount(2)
    await expect(rows.last().getByRole('cell').nth(4)).toHaveText('10')
  })

  test('SA-09: los filtros de lotes usan los parámetros del servidor', async ({
    page,
  }) => {
    const batchRequests: URL[] = []

    page.on('request', (request) => {
      const url = new URL(request.url())

      if (url.pathname.endsWith('/api/v1/batches/')) {
        batchRequests.push(url)
      }
    })

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/inventory/batches')

    const row = page.getByRole('row').filter({ hasText: batchNumber })

    await expect(row).toBeVisible()

    // The created batch expires in 90 days, so a past boundary hides it.
    await page.getByLabel('Vence antes de').fill('2000-01-01')

    await expect(row).toHaveCount(0)
    expect(
      batchRequests.some(
        (url) => url.searchParams.get('expires_before') === '2000-01-01',
      ),
    ).toBe(true)

    await page.getByRole('button', { name: 'Limpiar filtros' }).click()

    await expect(row).toBeVisible()

    await page.getByLabel('Solo con stock').check()

    await expect(row).toBeVisible()
    expect(
      batchRequests.some((url) => url.searchParams.get('has_stock') === 'true'),
    ).toBe(true)

    const today = format(new Date(), 'yyyy-MM-dd')

    await page.getByLabel('Vence antes de').fill(today)

    await expect(row).toHaveCount(0)
  })
})
