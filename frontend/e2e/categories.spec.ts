import { expect, test } from '@playwright/test'
import {
  ADMIN,
  apiLogin,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  type CategoryRecord,
  type ProductRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const stamp = Date.now()
const uiCategoryName = `000 Cat UI ${stamp}`
const uiEditedName = `000 Cat UI ${stamp} editada`
const blockedName = `001 Cat bloqueada ${stamp}`

let token = ''
let blockedCategory: CategoryRecord | null = null
let blockingProduct: ProductRecord | null = null

test.describe.configure({ mode: 'serial' })

test.describe('Categorías: CRUD y eliminación bloqueada', () => {
  test.beforeAll(async ({ request }) => {
    token = await apiLogin(request, ADMIN)
    blockedCategory = await createCategory(request, token, blockedName)
    blockingProduct = await createProduct(request, token, {
      category_id: blockedCategory.id,
      name: `E2E Producto bloqueo ${stamp}`,
      description: null,
      sku_or_barcode: `E2E-CAT-${stamp}`,
      unit_of_measure: 'Units',
      base_price: '10.00',
      min_stock_threshold: 1,
      is_active: true,
    })
  })

  test.afterAll(async ({ request }) => {
    if (blockingProduct !== null) {
      await deleteProduct(request, token, blockingProduct.id)
    }

    if (blockedCategory !== null) {
      await deleteCategory(request, token, blockedCategory.id)
    }
  })

  test('FR-CAT-01: crear, editar y eliminar una categoría desde la UI', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/categories')

    await page.getByRole('button', { name: 'Nueva categoría' }).click()

    const createDialog = page.getByRole('dialog', { name: 'Nueva categoría' })

    await createDialog.getByLabel('Nombre').fill(uiCategoryName)
    await createDialog.getByLabel('Descripción').fill('Creada por la suite E2E.')
    await createDialog.getByRole('button', { name: 'Crear categoría' }).click()

    await expect(createDialog).toHaveCount(0)

    const createdRow = page.getByRole('row').filter({ hasText: uiCategoryName })

    await expect(createdRow).toBeVisible()
    await createdRow
      .getByRole('button', { name: `Editar ${uiCategoryName}` })
      .click()

    const editDialog = page.getByRole('dialog', { name: 'Editar categoría' })
    const nameInput = editDialog.getByLabel('Nombre')

    await expect(nameInput).toHaveValue(uiCategoryName)
    await nameInput.fill(uiEditedName)
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click()

    await expect(editDialog).toHaveCount(0)

    const editedRow = page.getByRole('row').filter({ hasText: uiEditedName })

    await expect(editedRow).toBeVisible()
    await editedRow
      .getByRole('button', { name: `Eliminar ${uiEditedName}` })
      .click()

    const deleteDialog = page.getByRole('dialog', {
      name: 'Eliminar categoría',
    })

    await deleteDialog.getByRole('button', { name: 'Eliminar' }).click()

    await expect(deleteDialog).toHaveCount(0)
    await expect(
      page.getByRole('row').filter({ hasText: uiEditedName }),
    ).toHaveCount(0)
  })

  test('FR-CAT-04: eliminar una categoría en uso muestra un mensaje legible', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/categories')

    const blockedRow = page.getByRole('row').filter({ hasText: blockedName })

    await expect(blockedRow).toBeVisible()
    // Columnas: Categoría, Productos, Acciones. B7: el backend no expone conteos.
    await expect(blockedRow.getByRole('cell').nth(1)).toHaveText('—')
    await blockedRow
      .getByRole('button', { name: `Eliminar ${blockedName}` })
      .click()

    const dialog = page.getByRole('dialog', { name: 'Eliminar categoría' })

    await dialog.getByRole('button', { name: 'Eliminar' }).click()

    await expect(
      dialog.getByText('No se puede eliminar: tiene productos asociados.'),
    ).toBeVisible()
    await expect(dialog).toBeVisible()
    await expect(blockedRow).toBeVisible()

    await dialog.getByRole('button', { name: 'Cancelar' }).click()
  })
})
