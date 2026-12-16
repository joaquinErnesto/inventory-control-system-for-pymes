import { expect, test } from '@playwright/test'
import {
  ADMIN,
  apiLogin,
  getBatch,
  listLosses,
  listTransactions,
  receiveBatch,
  searchProducts,
  type BatchRecord,
  type ProductRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

function localDate(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

const stamp = Date.now()
const batchNumber = `SA08-${stamp}`
const expiration = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10)

let token = ''
let product: ProductRecord
let batch: BatchRecord

test.describe.configure({ mode: 'serial' })

test.describe('SA-08: pérdida completa', () => {
  test.beforeAll(async ({ request }) => {
    token = await apiLogin(request, ADMIN)
    product = (await searchProducts(request, token, 'Coca-Cola'))[0]

    if (!product) {
      throw new Error('The test database has no Coca-Cola product for the loss.')
    }

    batch = await receiveBatch(request, token, {
      product_id: product.id,
      supplier_id: null,
      batch_number: batchNumber,
      initial_quantity: 10,
      cost_price: '1.00',
      selling_price: '2.00',
      expiration_date: expiration,
      notes: 'Batch created by the SA-08 E2E suite.',
    })
  })

  test('SA-08: registrar una pérdida descuenta stock y crea el movimiento', async ({
    page,
    request,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/losses/new')

    await page.getByLabel('Buscar producto').fill(product.name)
    await page.getByRole('button', { name: `Seleccionar ${product.name}` }).click()
    await page.getByRole('button', { name: `Seleccionar lote ${batchNumber}` }).click()

    await page.getByLabel('Cantidad perdida').fill('3')
    await page.getByLabel('Motivo').selectOption({ label: 'Vencido' })
    await page.getByRole('button', { name: 'Registrar pérdida' }).click()

    await expect(page).toHaveURL(/\/losses$/)

    const updated = await getBatch(request, token, batch.id)

    expect(updated.current_quantity).toBe(7)

    const losses = await listLosses(request, token, {
      skip: 0,
      limit: 100,
      sort: 'logged_at',
      order: 'desc',
    })

    const loss = losses.data.find(
      (record) => record.batch_id === batch.id && record.quantity_lost === 3,
    )

    expect(loss, 'the loss must be persisted for the batch').toBeDefined()
    expect(loss?.reason).toBe('Expired')

    const movements = await listTransactions(request, token, {
      skip: 0,
      limit: 100,
      sort: 'performed_at',
      order: 'desc',
    })

    expect(
      movements.data.some(
        (movement) =>
          movement.batch_id === batch.id &&
          movement.transaction_type === 'LOSS' &&
          movement.loss_id === loss?.id,
      ),
      'the loss must create a LOSS ledger entry linked to the loss',
    ).toBe(true)
  })

  test('SA-08: la cantidad se limita al stock disponible del lote', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/losses/new')

    await page.getByLabel('Buscar producto').fill(product.name)
    await page.getByRole('button', { name: `Seleccionar ${product.name}` }).click()
    await page.getByRole('button', { name: `Seleccionar lote ${batchNumber}` }).click()

    await page.getByLabel('Cantidad perdida').fill('999')

    await expect(
      page.getByRole('alert').filter({
        hasText: 'La cantidad supera las 7 unidades disponibles del lote.',
      }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Registrar pérdida' }),
    ).toBeDisabled()
  })

  test('B5: el historial filtra pérdidas por producto, motivo y fecha en el servidor', async ({
    page,
    request,
  }) => {
    const today = localDate()
    const filtered = await listLosses(request, token, {
      skip: 0,
      limit: 100,
      sort: 'logged_at',
      order: 'desc',
      product_id: product.id,
      reason: 'Expired',
      start_date: `${today}T00:00:00`,
      end_date: `${today}T23:59:59`,
    })

    expect(filtered.data.some((record) => record.batch_id === batch.id)).toBe(
      true,
    )

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/losses')

    await page.getByLabel('Producto').selectOption({ label: product.name })
    await page.getByLabel('Motivo', { exact: true }).selectOption({
      label: 'Vencido',
    })
    await page.getByLabel('Desde').fill(today)
    await page.getByLabel('Hasta').fill(today)

    await expect(
      page.getByRole('table', { name: 'Pérdidas registradas' }).getByText(
        batchNumber,
      ),
    ).toBeVisible()

    await page.getByLabel('Hasta').fill('')
    await page.getByLabel('Desde').fill(localDate(1))

    await expect(
      page.getByText('No hay pérdidas con estos filtros.'),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Limpiar filtros' }).first().click()

    await expect(
      page.getByRole('table', { name: 'Pérdidas registradas' }).getByText(
        batchNumber,
      ),
    ).toBeVisible()
  })
})
