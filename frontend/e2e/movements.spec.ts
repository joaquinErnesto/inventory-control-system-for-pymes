import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  ADMIN,
  EMPLOYEE,
  apiLogin,
  getTransactionSummary,
  listTransactions,
  type TransactionSummaryRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const MOVEMENTS_PATH = '/inventory/movements'

function summaryTotalLabel(total: number): string {
  return total === 1
    ? '1 movimiento en total'
    : `${total} movimientos en total`
}

function listTotalLabel(total: number): string {
  return total === 1
    ? '1 movimiento registrado'
    : `${total} movimientos registrados`
}

function summaryRegion(page: Page): Locator {
  return page.getByRole('region', { name: 'Resumen de movimientos' })
}

function summaryCard(page: Page, label: string): Locator {
  return summaryRegion(page).locator('article').filter({ hasText: label })
}

function movementsTable(page: Page): Locator {
  return page.getByRole('table', { name: 'Movimientos de inventario' })
}

async function expectSummaryCards(
  page: Page,
  summary: TransactionSummaryRecord,
): Promise<void> {
  const region = summaryRegion(page)

  await expect(
    region.getByText(summaryTotalLabel(summary.total_transactions)),
  ).toBeVisible()

  await expect(
    summaryCard(page, 'Entradas').locator('p').first(),
  ).toHaveText(String(summary.incoming_transactions))
  await expect(
    summaryCard(page, 'Salidas').locator('p').first(),
  ).toHaveText(String(summary.outgoing_transactions))
  await expect(
    summaryCard(page, 'Pérdidas').locator('p').first(),
  ).toHaveText(String(summary.loss_transactions))
  await expect(
    summaryCard(page, 'Ajustes').locator('p').first(),
  ).toHaveText(String(summary.adjustment_transactions))
}

test.describe('Movimientos: administrador y empleado', () => {
  test('FR-MOV-04: el admin ve los totales reales del resumen general', async ({
    page,
    request,
  }) => {
    const token = await apiLogin(request, ADMIN)
    const summary = await getTransactionSummary(request, token)

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(MOVEMENTS_PATH)

    await expect(
      page.getByRole('heading', { level: 1, name: 'Movimientos' }),
    ).toBeVisible()
    await expect(
      summaryRegion(page).getByRole('heading', {
        name: 'Resumen general',
      }),
    ).toBeVisible()

    await expectSummaryCards(page, summary)

    await expect(
      page.getByText(
        'Totales de todo el inventario. No cambian con los filtros de la tabla.',
      ),
    ).toBeVisible()

    // Admin-only catalog: employees must never load this filter.
    await expect(page.getByLabel('Usuario', { exact: true })).toBeVisible()
  })

  test('FR-MOV-01: el filtro de tipo consulta al servidor y actualiza el contador', async ({
    page,
    request,
  }) => {
    const token = await apiLogin(request, ADMIN)
    const all = await listTransactions(request, token, { skip: 0, limit: 1 })
    const outgoing = await listTransactions(request, token, {
      skip: 0,
      limit: 1,
      transaction_type: 'OUT',
    })

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(MOVEMENTS_PATH)

    await expect(movementsTable(page)).toHaveAttribute('aria-busy', 'false')
    await expect(
      page.getByText(listTotalLabel(all.pagination.total_items), {
        exact: true,
      }),
    ).toBeVisible()

    const typeRequest = page.waitForRequest((request) => {
      const url = new URL(request.url())

      return (
        url.pathname.endsWith('/inventory-transactions/') &&
        url.searchParams.get('transaction_type') === 'OUT'
      )
    })

    await page.getByLabel('Tipo').selectOption({ label: 'Salida' })
    await typeRequest

    await expect(
      page.getByText(listTotalLabel(outgoing.pagination.total_items), {
        exact: true,
      }),
    ).toBeVisible()

    if (outgoing.pagination.total_items === 0) {
      await expect(
        page.getByText('No hay movimientos registrados.'),
      ).toBeVisible()
    } else {
      const labels = await movementsTable(page)
        .locator('tbody tr td:nth-child(2)')
        .allTextContents()

      expect(labels.length).toBeGreaterThan(0)
      expect(new Set(labels)).toEqual(new Set(['Salida']))
    }

    const resetRequest = page.waitForRequest((request) => {
      const url = new URL(request.url())

      return (
        url.pathname.endsWith('/inventory-transactions/') &&
        !url.searchParams.has('transaction_type')
      )
    })

    await page.getByRole('button', { name: 'Limpiar filtros' }).click()
    await resetRequest

    await expect(
      page.getByText(listTotalLabel(all.pagination.total_items), {
        exact: true,
      }),
    ).toBeVisible()
  })

  test('FR-MOV-02: los filtros de fecha se envían sin zona y se muestran en es', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(MOVEMENTS_PATH)

    await expect(movementsTable(page)).toHaveAttribute('aria-busy', 'false')

    const dateRequest = page.waitForRequest((request) => {
      const url = new URL(request.url())

      return (
        url.pathname.endsWith('/inventory-transactions/') &&
        url.searchParams.get('start_date') === '2020-01-01T00:00:00' &&
        url.searchParams.get('end_date') === '2030-12-31T23:59:59'
      )
    })

    await page.getByLabel('Desde').fill('2020-01-01')
    await page.getByLabel('Hasta').fill('2030-12-31')

    const sent = new URL((await dateRequest).url())

    expect(sent.searchParams.get('start_date')).toBe('2020-01-01T00:00:00')
    expect(sent.searchParams.get('end_date')).toBe('2030-12-31T23:59:59')
    expect(sent.searchParams.get('start_date')).not.toContain('Z')
    expect(sent.searchParams.get('end_date')).not.toContain('Z')

    await expect(
      page.getByText('Del 1 ene 2020 al 31 dic 2030'),
    ).toBeVisible()
  })

  test('FR-MOV-05: la tabla respeta el contador, el orden del servidor y la paginación', async ({
    page,
    request,
  }) => {
    const token = await apiLogin(request, ADMIN)
    const pageSize = 20
    const all = await listTransactions(request, token, {
      skip: 0,
      limit: pageSize,
      sort: 'performed_at',
      order: 'desc',
    })

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(MOVEMENTS_PATH)

    await expect(movementsTable(page)).toHaveAttribute('aria-busy', 'false')
    await expect(
      page.getByText(listTotalLabel(all.pagination.total_items), {
        exact: true,
      }),
    ).toBeVisible()

    if (all.pagination.total_items > 0) {
      const lastItem = Math.min(pageSize, all.pagination.total_items)

      await expect(
        page.getByText(
          `Mostrando 1–${lastItem} de ${all.pagination.total_items}`,
        ),
      ).toBeVisible()
      await expect(
        page.getByRole('navigation', { name: 'Paginación' }),
      ).toBeVisible()
    }

    const dateHeader = page.getByRole('columnheader', {
      name: 'Fecha y hora',
    })
    const quantityHeader = page.getByRole('columnheader', {
      name: 'Cantidad',
    })

    await expect(dateHeader).toHaveAttribute('aria-sort', 'descending')
    await expect(quantityHeader).toHaveAttribute('aria-sort', 'none')

    const dateAscending = page.waitForRequest((request) => {
      const url = new URL(request.url())

      return (
        url.pathname.endsWith('/inventory-transactions/') &&
        url.searchParams.get('sort') === 'performed_at' &&
        url.searchParams.get('order') === 'asc' &&
        url.searchParams.get('skip') === '0'
      )
    })

    await page.getByRole('button', { name: 'Fecha y hora' }).click()
    await dateAscending

    await expect(dateHeader).toHaveAttribute('aria-sort', 'ascending')
    await expect(quantityHeader).toHaveAttribute('aria-sort', 'none')

    const quantityAscending = page.waitForRequest((request) => {
      const url = new URL(request.url())

      return (
        url.pathname.endsWith('/inventory-transactions/') &&
        url.searchParams.get('sort') === 'quantity_changed' &&
        url.searchParams.get('order') === 'asc' &&
        url.searchParams.get('skip') === '0'
      )
    })

    await page.getByRole('button', { name: 'Cantidad' }).click()
    await quantityAscending

    await expect(quantityHeader).toHaveAttribute('aria-sort', 'ascending')
    await expect(dateHeader).toHaveAttribute('aria-sort', 'none')
  })

  test('FR-MOV-03 + FR-MOV-04: el empleado no carga usuarios y ve solo sus totales', async ({
    page,
    request,
  }) => {
    const token = await apiLogin(request, EMPLOYEE)
    const summary = await getTransactionSummary(request, token)
    const employeeMovements = await listTransactions(request, token, {
      skip: 0,
      limit: 20,
      sort: 'performed_at',
      order: 'desc',
    })

    await loginAs(page, EMPLOYEE, /\/operacion$/)

    const requests: URL[] = []

    page.on('request', (request) => {
      requests.push(new URL(request.url()))
    })

    await page.goto(MOVEMENTS_PATH)

    await expect(
      summaryRegion(page).getByRole('heading', { name: 'Tus totales' }),
    ).toBeVisible()
    await expectSummaryCards(page, summary)
    await expect(
      page.getByText(
        'Solo se cuentan tus movimientos. Los filtros de la tabla no alteran estos totales.',
      ),
    ).toBeVisible()

    await expect(page.getByLabel('Usuario', { exact: true })).toHaveCount(0)

    // Wait for both catalogs an employee is allowed to load before checking
    // that `GET /users` was never requested.
    await expect
      .poll(() => page.getByLabel('Producto').locator('option').count())
      .toBeGreaterThan(1)
    await expect
      .poll(() => page.getByLabel('Lote').locator('option').count())
      .toBeGreaterThan(1)

    expect(
      requests.filter((url) => url.pathname.endsWith('/users/')),
      'the employee must not request the admin-only user catalog',
    ).toEqual([])

    const movementRequests = requests.filter((url) =>
      url.pathname.endsWith('/inventory-transactions/'),
    )

    expect(movementRequests.length).toBeGreaterThan(0)

    for (const url of movementRequests) {
      expect(url.searchParams.get('user_id')).toBeNull()
    }

    await expect(movementsTable(page)).toHaveAttribute('aria-busy', 'false')
    await expect(
      page.getByText(listTotalLabel(employeeMovements.pagination.total_items), {
        exact: true,
      }),
    ).toBeVisible()

    if (employeeMovements.pagination.total_items === 0) {
      await expect(
        page.getByText('No hay movimientos registrados.'),
      ).toBeVisible()
    } else {
      const users = await movementsTable(page)
        .locator('tbody tr td:nth-child(5)')
        .allTextContents()

      expect(users.length).toBeGreaterThan(0)
      expect(users.every((name) => name === EMPLOYEE.username)).toBe(true)
    }
  })
})
