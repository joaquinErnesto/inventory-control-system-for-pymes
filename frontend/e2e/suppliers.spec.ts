import { expect, test } from '@playwright/test'
import {
  ADMIN,
  apiLogin,
  deleteSupplier,
  searchSuppliersByName,
  type SupplierRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const stamp = Date.now()
const uiName = `000 Prov UI ${stamp}`
const uiEditedName = `000 Prov UI ${stamp} editado`

let token = ''

test.describe.configure({ mode: 'serial' })

test.describe('Proveedores: CRUD, búsqueda y agregados pendientes', () => {
  test.afterAll(async ({ request }) => {
    token = token || (await apiLogin(request, ADMIN))

    // Removes any supplier left behind by a failed run.
    const leftovers: SupplierRecord[] = await searchSuppliersByName(
      request,
      token,
      String(stamp),
    )

    for (const supplier of leftovers) {
      await deleteSupplier(request, token, supplier.id)
    }
  })

  test('FR-SUP-01: crear, buscar, editar y eliminar un proveedor desde la UI', async ({
    page,
    request,
  }) => {
    token = await apiLogin(request, ADMIN)

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/suppliers')

    await expect(
      page.getByRole('heading', { name: 'Proveedores' }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Nuevo proveedor' }).click()

    const createDialog = page.getByRole('dialog', { name: 'Nuevo proveedor' })

    await createDialog.getByLabel('Nombre', { exact: true }).fill(uiName)
    await createDialog
      .getByLabel('Persona de contacto')
      .fill('Marta Sánchez')
    await createDialog.getByLabel('Teléfono').fill('+53 21 64 2210')
    await createDialog
      .getByLabel('Correo electrónico')
      .fill('ventas@oriente.cu')
    await createDialog
      .getByLabel('Dirección')
      .fill('Calle Martí #104, Guantánamo')
    await createDialog.getByRole('button', { name: 'Crear proveedor' }).click()

    await expect(createDialog).toHaveCount(0)

    // FR-SUP-01: the server-side search finds the new supplier.
    const searchInput = page.getByRole('searchbox', {
      name: 'Buscar proveedores',
    })

    await searchInput.fill(uiName)

    const createdRow = page.getByRole('row').filter({ hasText: uiName })

    await expect(createdRow).toBeVisible()

    // FR-SUP-03: Lotes and Última entrada stay as em dash while B7 is open.
    // Columns: Proveedor, Contacto, Teléfono, Correo, Lotes, Última entrada.
    await expect(createdRow.getByRole('cell').nth(4)).toHaveText('—')
    await expect(createdRow.getByRole('cell').nth(5)).toHaveText('—')

    await createdRow
      .getByRole('button', { name: `Editar ${uiName}` })
      .click()

    const editDialog = page.getByRole('dialog', { name: 'Editar proveedor' })
    const nameInput = editDialog.getByLabel('Nombre', { exact: true })

    await expect(nameInput).toHaveValue(uiName)
    await expect(editDialog.getByLabel('Persona de contacto')).toHaveValue(
      'Marta Sánchez',
    )
    await expect(editDialog.getByLabel('Correo electrónico')).toHaveValue(
      'ventas@oriente.cu',
    )

    await nameInput.fill(uiEditedName)
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click()

    await expect(editDialog).toHaveCount(0)

    const editedRow = page.getByRole('row').filter({ hasText: uiEditedName })

    await expect(editedRow).toBeVisible()

    await editedRow
      .getByRole('button', { name: `Eliminar ${uiEditedName}` })
      .click()

    const deleteDialog = page.getByRole('dialog', {
      name: 'Eliminar proveedor',
    })

    await deleteDialog.getByRole('button', { name: 'Eliminar' }).click()

    await expect(deleteDialog).toHaveCount(0)
    await expect(
      page.getByRole('row').filter({ hasText: uiEditedName }),
    ).toHaveCount(0)
  })
})
