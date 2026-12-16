import { expect, test } from '@playwright/test'
import {
  ADMIN,
  EMPLOYEE,
  apiLogin,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  latestMovement,
  listBatches,
  searchProducts,
  type CategoryRecord,
  type ProductRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const stamp = Date.now()
const categoryName = `E2E Categoría ${stamp}`
const productName = `E2E Producto ${stamp}`
const editedName = `${productName} editado`
const uiProductName = `E2E UI ${stamp}`

let token = ''
let category: CategoryRecord | null = null
let product: ProductRecord | null = null

test.describe.configure({ mode: 'serial' })

test.describe('Productos: detalle y flujos E2E', () => {
  test.beforeAll(async ({ request }) => {
    token = await apiLogin(request, ADMIN)
    category = await createCategory(request, token, categoryName)
    product = await createProduct(request, token, {
      category_id: category.id,
      name: productName,
      description: 'Producto creado por la suite E2E.',
      sku_or_barcode: `E2E-${stamp}`,
      unit_of_measure: 'Units',
      base_price: '45.90',
      min_stock_threshold: 4,
      is_active: true,
    })
  })

  test.afterAll(async ({ request }) => {
    if (product !== null) {
      await deleteProduct(request, token, product.id)
    }

    if (category !== null) {
      await deleteCategory(request, token, category.id)
    }
  })

  test('FR-PROD-07: la lista muestra el stock real del producto sin lotes (0)', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/products')

    await page.getByLabel('Buscar productos').fill(productName)

    const row = page.getByRole('row').filter({ hasText: productName })

    await expect(row).toBeVisible()
    // Columnas: Producto, Categoría, Unidad, Precio base, Stock, Mínimo, Estado.
    await expect(row.getByRole('cell').nth(4)).toHaveText('0')
  })

  test('FR-PROD-07: la lista y el detalle muestran la suma de los lotes', async ({
    page,
    request,
  }) => {
    const seeded = (await searchProducts(request, token, 'Coca-Cola'))[0]

    if (!seeded) {
      throw new Error('The test database has no Coca-Cola product for stock.')
    }

    const batches = await listBatches(request, token, {
      product_id: seeded.id,
      limit: 100,
    })
    const expected = batches.data.reduce(
      (total, batch) => total + batch.current_quantity,
      0,
    )

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(`/products/${seeded.id}`)

    const stockValue = page
      .locator('dt', { hasText: /^Stock$/ })
      .locator('..')
      .locator('dd')

    await expect(stockValue).toHaveText(String(expected))

    await page.goto('/products')
    await page.getByLabel('Buscar productos').fill(seeded.name)

    const row = page.getByRole('row').filter({ hasText: seeded.name })

    await expect(row.getByRole('cell').nth(4)).toHaveText(String(expected))
  })

  test('FR-PROD-08: el detalle muestra la ficha, la categoría y los movimientos', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(`/products/${product?.id}`)

    await expect(
      page.getByRole('heading', { level: 1, name: productName }),
    ).toBeVisible()
    await expect(page.getByText(categoryName, { exact: true })).toBeVisible()
    await expect(page.getByText('Unidades', { exact: true })).toBeVisible()
    await expect(page.getByText(/45,90/)).toBeVisible()
    await expect(
      page.getByRole('heading', { name: 'Movimientos' }),
    ).toBeVisible()
    await expect(
      page.getByText('Sin movimientos registrados.'),
    ).toBeVisible()

    const stockValue = page
      .locator('dt', { hasText: /^Stock$/ })
      .locator('..')
      .locator('dd')

    await expect(stockValue).toHaveText('0')
  })

  test('FR-PROD-09: el panel de lotes queda para el incremento de inventario y no existe acción de desactivar', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(`/products/${product?.id}`)

    await expect(
      page.getByRole('heading', { name: 'Lotes' }),
    ).toBeVisible()
    await expect(
      page.getByText(/el backend ya permite filtrar los lotes por producto/i),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: /desactivar/i }),
    ).toHaveCount(0)
  })

  test('FR-PROD-09: el empleado ve el detalle pero no el enlace de edición', async ({
    page,
  }) => {
    await loginAs(page, EMPLOYEE, /\/operacion$/)
    await page.goto(`/products/${product?.id}`)

    await expect(
      page.getByRole('heading', { level: 1, name: productName }),
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Editar producto' }),
    ).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: /desactivar/i }),
    ).toHaveCount(0)
  })

  test('FR-PROD-08 + B3: los movimientos muestran el lote y el usuario reales', async ({
    page,
    request,
  }) => {
    const latest = await latestMovement(request, token)

    if (latest === null) {
      throw new Error(
        'The test database has no ledger entries; run the backend seeder first.',
      )
    }

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto(`/products/${latest.product_id}`)

    const table = page.getByRole('table', {
      name: 'Movimientos del producto',
    })

    await expect(table).toBeVisible()

    const firstRow = table.locator('tbody tr').first()

    await expect(firstRow).toBeVisible()

    // Columnas: Fecha, Tipo, Cantidad, Lote, Usuario, Notas.
    // `B3`: the names are the backend joins; a batch without a number is `—`.
    await expect(firstRow.getByRole('cell').nth(3)).toHaveText(
      latest.batch_number ?? '—',
    )
    await expect(firstRow.getByRole('cell').nth(4)).toHaveText(latest.username)
  })

  test('FR-PROD-04/06: crear, editar y eliminar un producto desde la UI', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/products/new')

    await page.getByLabel('Nombre').fill(uiProductName)
    await page.getByLabel('Categoría').selectOption({ label: categoryName })
    await page.getByLabel('Precio base (CUP)').fill('12.34')
    await page.getByRole('button', { name: 'Crear producto' }).click()

    await expect(page).toHaveURL(/\/products$/)

    await page.getByLabel('Buscar productos').fill(uiProductName)

    const createdRow = page.getByRole('row').filter({ hasText: uiProductName })

    await expect(createdRow).toBeVisible()

    await createdRow
      .getByRole('link', { name: `Editar ${uiProductName}` })
      .click()

    await expect(page.getByRole('heading', { name: 'Editar producto' })).toBeVisible()
    await page.getByLabel('Nombre').fill(editedName)
    await page.getByRole('button', { name: 'Guardar cambios' }).click()

    await expect(page).toHaveURL(/\/products$/)

    await page.getByLabel('Buscar productos').fill(editedName)
    await expect(
      page.getByRole('row').filter({ hasText: editedName }),
    ).toBeVisible()

    await page
      .getByRole('link', { name: editedName })
      .first()
      .click()

    await expect(
      page.getByRole('heading', { level: 1, name: editedName }),
    ).toBeVisible()
    await expect(page.getByText(/12,34/)).toBeVisible()

    await page.goto('/products')
    await page.getByLabel('Buscar productos').fill(editedName)
    await page
      .getByRole('button', { name: `Eliminar ${editedName}` })
      .click()

    const dialog = page.getByRole('dialog', { name: 'Eliminar producto' })

    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Eliminar' }).click()

    await expect(page.getByText('No se encontraron productos.')).toBeVisible()
  })
})
