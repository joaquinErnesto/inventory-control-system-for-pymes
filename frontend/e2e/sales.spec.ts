import { expect, test } from '@playwright/test'
import Decimal from 'decimal.js'
import {
  ADMIN,
  apiLogin,
  createSale,
  getBatch,
  getSale,
  listBatches,
  listSales,
  listTransactions,
  searchProducts,
  type BatchRecord,
  type ProductRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const moneyFormatter = new Intl.NumberFormat('es', {
  style: 'currency',
  currency: 'CUP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function money(value: string): string {
  return moneyFormatter.format(new Decimal(value).toNumber())
}

function localDate(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

let token = ''
let product: ProductRecord
let batch: BatchRecord
let stockBefore = 0
let saleId: number | null = null

test.describe.configure({ mode: 'serial' })

test.describe('SA-07 + SA-11: venta completa y recibo imprimible', () => {
  test.beforeAll(async ({ request }) => {
    token = await apiLogin(request, ADMIN)
    product = (await searchProducts(request, token, 'Coca-Cola'))[0]

    if (!product) {
      throw new Error('The test database has no Coca-Cola product to sell.')
    }

    const batches = await listBatches(request, token, {
      product_id: product.id,
      has_stock: 'true',
      skip: 0,
      limit: 100,
      sort: 'expiration_date',
      order: 'asc',
    })

    batch = batches.data[0]

    if (!batch) {
      throw new Error('The test database has no sellable batch for the product.')
    }

    stockBefore = batch.current_quantity
  })

  test('SA-07: el POS crea la venta, descuenta stock y genera el movimiento', async ({
    page,
    request,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/pos')

    await page.getByLabel('Buscar productos').fill(product.name)
    await page.getByRole('button', { name: `Seleccionar ${product.name}` }).click()

    const batchLabel = batch.batch_number ?? String(batch.id)

    await page
      .getByRole('button', { name: `Agregar lote ${batchLabel} a la venta` })
      .click()

    await expect(
      page.getByRole('region', { name: 'Carrito de la venta' }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Confirmar venta' }).click()

    await expect(page).toHaveURL(/\/sales\/\d+\/receipt$/)

    const receiptPath = new URL(page.url()).pathname
    const createdId = Number.parseInt(receiptPath.split('/')[2] ?? '', 10)

    expect(Number.isInteger(createdId)).toBe(true)
    saleId = createdId

    const sale = await getSale(request, token, createdId)

    expect(sale.total_amount).toBe(
      new Decimal(batch.selling_price).toFixed(2),
    )
    expect(sale.items).toHaveLength(1)
    expect(sale.items[0]).toMatchObject({
      product_id: product.id,
      batch_id: batch.id,
      quantity_sold: 1,
      unit_price: batch.selling_price,
      subtotal: batch.selling_price,
    })

    await expect(
      page.getByRole('article', { name: `Recibo de venta #${createdId}` }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: `Recibo de venta #${createdId}`,
      }),
    ).toBeVisible()
    await expect(page.getByText(money(sale.total_amount)).first()).toBeVisible()

    const updated = await getBatch(request, token, batch.id)

    expect(updated.current_quantity).toBe(stockBefore - 1)

    const movements = await listTransactions(request, token, {
      skip: 0,
      limit: 100,
      sort: 'performed_at',
      order: 'desc',
    })

    expect(
      movements.data.some(
        (movement) =>
          movement.sale_id === createdId &&
          movement.transaction_type === 'OUT' &&
          movement.batch_id === batch.id,
      ),
      'the sale must create an OUT ledger entry linked to the sale',
    ).toBe(true)
  })

  test('SA-11: el recibo imprime solo el comprobante con sus datos reales', async ({
    page,
    request,
  }) => {
    let receiptId = saleId

    if (receiptId === null) {
      const created = await createSale(request, token, {
        customer_id: null,
        payment_method: 'Cash',
        payment_status: 'Paid',
        items: [
          {
            product_id: product.id,
            quantity_sold: 1,
            unit_price: batch.selling_price,
          },
        ],
      })

      receiptId = created.id
    }

    const sale = await getSale(request, token, receiptId)

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(`/sales/${receiptId}/receipt`)

    const article = page.getByRole('article', {
      name: `Recibo de venta #${receiptId}`,
    })

    await expect(article).toBeVisible()
    await expect(article.getByText(product.name, { exact: true })).toBeVisible()
    await expect(article.getByText(money(sale.total_amount)).first()).toBeVisible()

    await page.emulateMedia({ media: 'print' })

    // The print shell has no sidebar and every action is print-hidden.
    await expect(page.getByLabel('Barra lateral')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Nueva venta' })).toBeHidden()
    await expect(
      page.getByRole('button', { name: 'Imprimir recibo' }),
    ).toBeHidden()
    await expect(
      page.getByRole('link', { name: 'Volver al historial' }),
    ).toBeHidden()
    await expect(article).toBeVisible()

    await page.emulateMedia({ media: 'screen' })
  })

  test('B5: el historial filtra ventas por pago y fecha en el servidor', async ({
    page,
    request,
  }) => {
    const id = saleId

    if (id === null) {
      throw new Error('The sale was not created before the B5 filter test.')
    }

    const today = localDate()
    const filtered = await listSales(request, token, {
      skip: 0,
      limit: 100,
      sort: 'sold_at',
      order: 'desc',
      payment_method: 'Cash',
      payment_status: 'Paid',
      start_date: `${today}T00:00:00`,
      end_date: `${today}T23:59:59`,
    })

    expect(filtered.data.some((record) => record.id === id)).toBe(true)

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/sales')

    await page.getByLabel('Método de pago').selectOption({ label: 'Efectivo' })
    await page.getByLabel('Estado del pago').selectOption({ label: 'Pagado' })
    await page.getByLabel('Desde').fill(today)
    await page.getByLabel('Hasta').fill(today)

    await expect(
      page.getByRole('link', { name: `Ver recibo de la venta #${id}` }),
    ).toBeVisible()

    await page.getByLabel('Hasta').fill('')
    await page.getByLabel('Desde').fill(localDate(1))

    await expect(
      page.getByText('No hay ventas con estos filtros.'),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Limpiar filtros' }).first().click()

    await expect(
      page.getByRole('link', { name: `Ver recibo de la venta #${id}` }),
    ).toBeVisible()
  })
})
