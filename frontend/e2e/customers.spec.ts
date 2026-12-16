import { expect, test } from '@playwright/test'
import {
  ADMIN,
  apiLogin,
  deleteCustomer,
  searchCustomersByName,
  type CustomerRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const stamp = Date.now()
const uiName = `000 Cliente UI ${stamp}`
const uiEditedName = `000 Cliente UI ${stamp} editado`
const uiIdentification = `CI-${stamp}`

let token = ''

test.describe.configure({ mode: 'serial' })

test.describe('Clientes: CRUD, búsqueda y agregados del catálogo', () => {
  test.afterAll(async ({ request }) => {
    token = token || (await apiLogin(request, ADMIN))

    // Removes any customer left behind by a failed run.
    const leftovers: CustomerRecord[] = await searchCustomersByName(
      request,
      token,
      String(stamp),
    )

    for (const customer of leftovers) {
      await deleteCustomer(request, token, customer.id)
    }
  })

  test('FR-CUST-01: crear, buscar, editar y eliminar un cliente desde la UI', async ({
    page,
    request,
  }) => {
    token = await apiLogin(request, ADMIN)

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/customers')

    await expect(page.getByRole('heading', { name: 'Clientes' })).toBeVisible()

    await page.getByRole('button', { name: 'Nuevo cliente' }).click()

    const createDialog = page.getByRole('dialog', { name: 'Nuevo cliente' })

    await createDialog.getByLabel('Nombre', { exact: true }).fill(uiName)
    await createDialog.getByLabel('Identificación').fill(uiIdentification)
    await createDialog.getByLabel('Teléfono').fill('+53 555-9001')
    await createDialog
      .getByLabel('Correo electrónico')
      .fill('cliente.ui@example.com')
    await createDialog.getByLabel('Dirección').fill('Baracoa, Guantánamo')
    await createDialog.getByRole('button', { name: 'Crear cliente' }).click()

    await expect(createDialog).toHaveCount(0)

    // FR-CUST-01: the server-side search finds the new customer.
    const searchInput = page.getByRole('searchbox', {
      name: 'Buscar clientes',
    })

    await searchInput.fill(uiName)

    const createdRow = page.getByRole('row').filter({ hasText: uiName })

    await expect(createdRow).toBeVisible()
    await expect(createdRow.getByRole('cell').nth(1)).toHaveText(
      uiIdentification,
    )

    // FR-CUST-03: a new customer has 0 purchases, no last purchase and 0 total.
    // Columns: Cliente, Identificación, Teléfono, Correo, Compras,
    // Última compra, Total (CUP).
    await expect(createdRow.getByRole('cell').nth(4)).toHaveText('0')
    await expect(createdRow.getByRole('cell').nth(5)).toHaveText('—')
    await expect(createdRow.getByRole('cell').nth(6)).toContainText('0,00')

    await createdRow
      .getByRole('button', { name: `Editar ${uiName}` })
      .click()

    const editDialog = page.getByRole('dialog', { name: 'Editar cliente' })
    const nameInput = editDialog.getByLabel('Nombre', { exact: true })

    await expect(nameInput).toHaveValue(uiName)
    await expect(editDialog.getByLabel('Identificación')).toHaveValue(
      uiIdentification,
    )
    await expect(editDialog.getByLabel('Correo electrónico')).toHaveValue(
      'cliente.ui@example.com',
    )

    await nameInput.fill(uiEditedName)
    await editDialog.getByRole('button', { name: 'Guardar cambios' }).click()

    await expect(editDialog).toHaveCount(0)

    // The active search still points at the old name, so it must be refreshed
    // before the edited row can appear.
    await searchInput.fill(uiEditedName)

    const editedRow = page.getByRole('row').filter({ hasText: uiEditedName })

    await expect(editedRow).toBeVisible()

    await editedRow
      .getByRole('button', { name: `Eliminar ${uiEditedName}` })
      .click()

    const deleteDialog = page.getByRole('dialog', {
      name: 'Eliminar cliente',
    })

    await deleteDialog.getByRole('button', { name: 'Eliminar' }).click()

    await expect(deleteDialog).toHaveCount(0)
    await expect(
      page.getByRole('row').filter({ hasText: uiEditedName }),
    ).toHaveCount(0)
  })
})
