import { expect, test } from '@playwright/test'
import {
  ADMIN,
  EMPLOYEE,
  apiLogin,
  listBatches,
  listSuppliers,
  receiveBatch,
  searchProducts,
  type BatchRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8100/api/v1'

let token = ''
let auditableBatch: BatchRecord

test.describe.configure({ mode: 'serial' })

test.describe('SA-10: reportes', () => {
  test.beforeAll(async ({ request }) => {
    token = await apiLogin(request, ADMIN)

    const batches = await listBatches(request, token, {
      skip: 0,
      limit: 20,
      sort: 'received_date',
      order: 'desc',
    })

    auditableBatch = batches.data[0]

    if (!auditableBatch) {
      throw new Error('The test database has no batches to audit.')
    }
  })

  test('SA-10: el panel muestra los cuatro reportes al administrador', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/reports')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Reportes' }),
    ).toBeVisible()

    const hub = page.getByRole('list', { name: 'Reportes disponibles' })

    await expect(hub.getByRole('link')).toHaveCount(4)
    await expect(hub.getByRole('link', { name: /Stock bajo/ })).toBeVisible()
    await expect(
      hub.getByRole('link', { name: /Próximos a vencer/ }),
    ).toBeVisible()
    await expect(
      hub.getByRole('link', { name: /Desempeño de ventas/ }),
    ).toBeVisible()
    await expect(
      hub.getByRole('link', { name: /Auditoría de lote/ }),
    ).toBeVisible()

    // D-07: CSV export is out of the MVP, so the hub does not offer it.
    await expect(
      page.getByRole('button', { name: 'Exportar CSV' }),
    ).toHaveCount(0)
  })

  test('SA-10: stock bajo y próximos a vencer pintan datos reales y sus estados', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)

    await page.goto('/reports/low-stock')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Stock bajo' }),
    ).toBeVisible()
    await expect(
      page.getByRole('table', { name: 'Reporte de stock bajo' }),
    ).toBeVisible()
    await expect(
      page.getByText(/(\d+ productos? en o por debajo del mínimo)/),
    ).toBeVisible()

    await page.goto('/reports/expiring')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Próximos a vencer' }),
    ).toBeVisible()
    await expect(
      page.getByRole('table', { name: 'Reporte de próximos a vencer' }),
    ).toBeVisible()

    // The window is validated before it reaches the server (1–365 days).
    await page.getByLabel('Días').fill('0')
    await page.getByRole('button', { name: 'Aplicar' }).click()

    await expect(
      page.getByRole('alert').filter({
        hasText: 'Los días deben estar entre 1 y 365.',
      }),
    ).toBeVisible()

    await page.getByLabel('Días').fill('365')
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(page.getByText(/vencen en los próximos 365 días/)).toBeVisible()
  })

  test('SA-10 + B4: próximos a vencer muestra proveedor, precios y acciones del lote', async ({
    page,
    request,
  }) => {
    const product = (await searchProducts(request, token, 'Coca-Cola'))[0]
    const supplier = (await listSuppliers(request, token)).data[0]

    if (!product || !supplier) {
      throw new Error('The test database has no product or supplier for B4.')
    }

    const batchNumber = `SA10-B4-${Date.now()}`
    const expiration = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10)

    const batch = await receiveBatch(request, token, {
      product_id: product.id,
      supplier_id: supplier.id,
      batch_number: batchNumber,
      initial_quantity: 10,
      cost_price: '3.50',
      selling_price: '5.25',
      expiration_date: expiration,
      notes: 'Batch created by the SA-10 B4 E2E suite.',
    })

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/reports/expiring')

    const table = page.getByRole('table', {
      name: 'Reporte de próximos a vencer',
    })
    const row = table.getByRole('row').filter({ hasText: batchNumber })

    await expect(row).toBeVisible()
    await expect(row).toContainText(product.name)
    await expect(row).toContainText(supplier.name)
    await expect(row).toContainText('3,50')
    await expect(row).toContainText('5,25')

    await row.getByRole('link', { name: `Ver lote ${batchNumber}` }).click()
    await expect(page).toHaveURL(new RegExp(`/inventory/batches/${batch.id}$`))

    await page.goto('/reports/expiring')

    const prefillLink = page
      .getByRole('table', { name: 'Reporte de próximos a vencer' })
      .getByRole('row')
      .filter({ hasText: batchNumber })
      .getByRole('link', {
        name: `Registrar pérdida del lote ${batchNumber}`,
      })

    await prefillLink.click()

    await expect(page).toHaveURL(
      new RegExp(
        `/losses/new\\?batch_id=${batch.id}&product_id=${product.id}&product_name=`,
      ),
    )
    await expect(
      page.getByText(product.name, { exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: `Lote seleccionado ${batchNumber}` }),
    ).toBeVisible()
    await expect(
      page.getByText(`Lote ${batchNumber} · 10 unidades disponibles.`),
    ).toBeVisible()
  })

  test('SA-10: el desempeño de ventas muestra los KPI y la serie reales', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/v1/reports/sales-performance') &&
        response.request().method() === 'GET',
    )

    await page.goto('/reports/sales-performance')

    const response = await responsePromise

    expect(response.status()).toBe(200)

    const body = (await response.json()) as {
      data: {
        total_sales_count: number
      }
    }

    await expect(
      page.getByRole('heading', { level: 1, name: 'Desempeño de ventas' }),
    ).toBeVisible()

    const kpis = page.getByRole('region', { name: 'Indicadores del período' })

    await expect(kpis.getByRole('article')).toHaveCount(3)

    const salesValue = kpis
      .getByText('Ventas', { exact: true })
      .locator('..')
      .locator('p')
      .first()

    // The KPI is the backend value, never recomputed or invented in the client.
    await expect(salesValue).toHaveText(String(body.data.total_sales_count))

    await expect(kpis.getByText('Ingresos', { exact: true })).toBeVisible()
    await expect(kpis.getByText('Ticket promedio', { exact: true })).toBeVisible()

    await expect(
      page.getByRole('table', { name: 'Ventas del período' }),
    ).toBeVisible()
  })

  test('SA-10: la auditoría de lote se abre desde el selector', async ({
    page,
  }) => {
    const label = auditableBatch.batch_number?.trim() || `#${auditableBatch.id}`

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/reports/batch-audit')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Auditoría de lote' }),
    ).toBeVisible()

    const row = page.getByRole('row').filter({ hasText: label })

    await expect(row).toBeVisible()
    await row.getByRole('link', { name: `Ver auditoría del lote ${label}` }).click()

    await expect(page).toHaveURL(/\/reports\/batch-audit\/\d+$/)
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: `Auditoría del lote ${label}`,
      }),
    ).toBeVisible()
    await expect(
      page.getByRole('table', { name: `Auditoría del lote ${label}` }),
    ).toBeVisible()

    const available = page
      .locator('dt', { hasText: /^Disponible$/ })
      .locator('..')
      .locator('dd')

    await expect(available).toHaveText(String(auditableBatch.current_quantity))
    await expect(
      page.getByText('Saldo corrido calculado desde la cantidad inicial del lote.'),
    ).toBeVisible()
  })

  test('SA-10: el empleado recibe 403 real y la interfaz lo explica', async ({
    page,
    request,
  }) => {
    const employeeToken = await apiLogin(request, EMPLOYEE)

    const forbidden = await request.get(`${API_URL}/reports/low-stock`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    })

    expect(
      forbidden.status(),
      'GET /reports/low-stock must be admin-only',
    ).toBe(403)

    const body = await forbidden.json()

    await loginAs(page, ADMIN, /\/panel$/)

    // Replay the backend's real 403 body to prove the UI handles it, not just
    // the route guard that keeps the employee out of the page.
    await page.route('**/api/v1/reports/low-stock', async (route) => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify(body),
      })
    })

    await page.goto('/reports/low-stock')

    // SPEC §5.4: a 403 is not retried, so the message appears right away.
    await expect(
      page.getByRole('alert').filter({
        hasText: 'No tienes permisos para esta acción.',
      }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Reintentar' }),
    ).toBeVisible()
  })
})
