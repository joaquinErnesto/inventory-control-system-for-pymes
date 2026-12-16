import { expect, test, type Locator, type Page } from '@playwright/test'
import { format } from 'date-fns'
import {
  ADMIN,
  EMPLOYEE,
  apiLogin,
  getSalesPerformance,
  getTransactionSummary,
  listExpiringSoon,
  listLowStock,
  listSales,
  listTodayActivity,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const DATE_INPUT_FORMAT = 'yyyy-MM-dd'
const DAY_START = 'T00:00:00'
const DAY_END = 'T23:59:59'
const EXPIRING_DAYS = 30

/**
 * `D-06`: the day is an inclusive local calendar day sent as a wall-clock
 * timestamp, without `Z` and without timezone conversion.
 */
function today(): string {
  return format(new Date(), DATE_INPUT_FORMAT)
}

/** The innermost `DashboardCard` that renders the given `h2`. */
function card(page: Page, title: string): Locator {
  return page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    .last()
}

/**
 * The value paragraph of the KPI card that owns the exact label. The label to
 * value relationship is structural (`article`), so it works for both KPI
 * components and never confuses `Ventas` with the `Ingresos` hint.
 */
function kpi(scope: Page | Locator, label: string): Locator {
  return scope
    .getByText(label, { exact: true })
    .locator('xpath=ancestor::article[1]')
    .locator('p')
    .first()
}

/**
 * A panel shows one row per backend record, or its own empty message when the
 * endpoint returns nothing. Rows are never fabricated (`FR-DASH-03`).
 */
async function expectRowsOrEmpty(
  panel: Locator,
  expectedRows: number,
  emptyMessage: string,
): Promise<void> {
  if (expectedRows === 0) {
    await expect(panel.getByText(emptyMessage)).toBeVisible()
    return
  }

  await expect(panel.locator('li')).toHaveCount(expectedRows)
}

test.describe('FR-DASH: paneles', () => {
  test('FR-DASH-01 + SA-10: el panel admin pinta los cinco bloques con datos reales', async ({
    page,
    request,
  }) => {
    const token = await apiLogin(request, ADMIN)
    const day = today()

    // Expected values come from the same endpoints the panel calls.
    const performance = await getSalesPerformance(
      request,
      token,
      `${day}${DAY_START}`,
      `${day}${DAY_END}`,
    )
    const lowStock = await listLowStock(request, token)
    const expiring = await listExpiringSoon(request, token, EXPIRING_DAYS)
    const activity = await listTodayActivity(request, token, {
      skip: 0,
      limit: 8,
      sort: 'performed_at',
      order: 'desc',
    })
    const recentSales = await listSales(request, token, {
      skip: 0,
      limit: 5,
      sort: 'sold_at',
      order: 'desc',
    })

    await loginAs(page, ADMIN, /\/panel$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Panel' })).toBeVisible()

    await expect(kpi(page, 'Ventas de hoy')).toBeVisible()
    await expect(kpi(page, 'Tickets de hoy')).toHaveText(
      String(performance.total_sales_count),
    )
    await expect(kpi(page, 'Ticket promedio')).toBeVisible()

    await expectRowsOrEmpty(
      card(page, 'Atención requerida: stock bajo'),
      lowStock.length,
      'No hay productos con stock bajo.',
    )
    await expectRowsOrEmpty(
      card(page, 'Próximos a vencer'),
      expiring.length,
      `No hay lotes por vencer en los próximos ${EXPIRING_DAYS} días.`,
    )
    await expectRowsOrEmpty(
      card(page, 'Actividad de hoy'),
      activity.data.length,
      'Todavía no hay movimientos hoy.',
    )
    await expectRowsOrEmpty(
      card(page, 'Ventas recientes'),
      recentSales.data.length,
      'Todavía no hay ventas registradas.',
    )

    if (recentSales.data.length > 0) {
      await expect(
        card(page, 'Ventas recientes').getByText(
          `Venta #${recentSales.data[0].id}`,
          { exact: true },
        ),
      ).toBeVisible()
    }

    // The money KPIs are the backend values, not a client recomputation: the
    // report for the same day must render exactly the same text.
    const revenue = await kpi(page, 'Ventas de hoy').innerText()
    const average = await kpi(page, 'Ticket promedio').innerText()

    await page.goto('/reports/sales-performance')
    await page.getByLabel('Desde').fill(day)
    await page.getByLabel('Hasta').fill(day)
    await page.getByRole('button', { name: 'Consultar' }).click()

    const reportKpis = page.getByRole('region', {
      name: 'Indicadores del período',
    })

    await expect(reportKpis.getByRole('article')).toHaveCount(3)
    await expect(kpi(reportKpis, 'Ingresos')).toHaveText(revenue)
    await expect(kpi(reportKpis, 'Ticket promedio')).toHaveText(average)
    await expect(kpi(reportKpis, 'Ventas')).toHaveText(
      String(performance.total_sales_count),
    )
  })

  test('FR-DASH-02 + FR-DASH-05: el panel del empleado usa sus datos y nunca pide reportes', async ({
    page,
    request,
  }) => {
    const token = await apiLogin(request, EMPLOYEE)
    const summary = await getTransactionSummary(request, token)
    const activity = await listTodayActivity(request, token, {
      skip: 0,
      limit: 8,
      sort: 'performed_at',
      order: 'desc',
    })

    const reportRequests: string[] = []

    page.on('request', (outgoing) => {
      if (outgoing.url().includes('/api/v1/reports/')) {
        reportRequests.push(outgoing.url())
      }
    })

    await loginAs(page, EMPLOYEE, /\/operacion$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Operación' }),
    ).toBeVisible()

    await expect(kpi(page, 'Movimientos')).toHaveText(
      String(summary.total_transactions),
    )
    await expect(kpi(page, 'Pérdidas')).toHaveText(
      String(summary.loss_transactions),
    )
    await expect(kpi(page, 'Ajustes')).toHaveText(
      String(summary.adjustment_transactions),
    )

    await expectRowsOrEmpty(
      card(page, 'Mi actividad de hoy'),
      activity.data.length,
      'Todavía no registraste movimientos hoy.',
    )
    await expect(
      page.getByRole('heading', { level: 2, name: 'Catálogo rápido' }),
    ).toBeVisible()

    // Only the employee dashboard is rendered.
    await expect(page.getByText('Ventas de hoy', { exact: true })).toHaveCount(0)
    await expect(
      page.getByText('Atención requerida: stock bajo', { exact: true }),
    ).toHaveCount(0)

    // `FR-DASH-02`: no admin-only report endpoint is requested.
    expect(reportRequests).toEqual([])

    // `FR-DASH-05`: the admin panel sends the employee back to their board.
    await page.goto('/panel')
    await expect(page).toHaveURL(/\/operacion$/)
  })

  test('FR-DASH-04: el fallo de una tarjeta no tumba el panel', async ({
    page,
  }) => {
    await page.route('**/api/v1/reports/low-stock*', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Fallo simulado' }),
      }),
    )

    await loginAs(page, ADMIN, /\/panel$/)

    const lowStock = card(page, 'Atención requerida: stock bajo')

    await expect(lowStock.getByRole('alert')).toHaveText(
      'Ocurrió un error en el servidor. Inténtalo de nuevo.',
    )
    await expect(
      lowStock.getByRole('button', { name: 'Reintentar' }),
    ).toBeVisible()

    // The other cards keep their own data and the session survives the error.
    await expect(kpi(page, 'Tickets de hoy')).toBeVisible()
    await expect(
      page.getByRole('heading', { level: 2, name: 'Ventas recientes' }),
    ).toBeVisible()
    await expect(page).toHaveURL(/\/panel$/)
  })
})
