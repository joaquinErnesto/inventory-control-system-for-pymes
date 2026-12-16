import { expect, test } from '@playwright/test'
import {
  ADMIN,
  apiLogin,
  listCategories,
  type CategoryRecord,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8100/api/v1'

type ValidationError = {
  field: string
  message: string
}

let token = ''
let category: CategoryRecord

test.describe.configure({ mode: 'serial' })

test.describe('SA-06: contrato de formularios', () => {
  test.beforeAll(async ({ request }) => {
    token = await apiLogin(request, ADMIN)

    const categories = await listCategories(request, token)

    category = categories.data[0]

    if (!category) {
      throw new Error('The test database has no categories for the form.')
    }
  })

  test('SA-06: la validación del cliente enfoca el primer campo inválido', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/products/new')

    await page.getByRole('button', { name: 'Crear producto' }).click()

    await expect(
      page.getByRole('alert').filter({
        hasText: 'El nombre debe tener al menos 3 caracteres.',
      }),
    ).toBeVisible()
    await expect(page.getByLabel('Nombre')).toBeFocused()
    await expect(
      page.getByRole('alert').filter({
        hasText: 'Selecciona una categoría.',
      }),
    ).toBeVisible()
  })

  test('SA-06: el 422 del backend se mapea a los campos y enfoca el primero', async ({
    page,
    request,
  }) => {
    // Obtain a genuine FastAPI 422 envelope from the running backend. The
    // frontend mirrors these rules, so the browser cannot produce it on its
    // own; replaying the real body proves the mapping and the focus order.
    const invalid = await request.post(`${API_URL}/products/`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        category_id: category.id,
        name: 'ab',
        unit_of_measure: 'Units',
        base_price: '1.999',
      },
    })

    expect(
      invalid.status(),
      'an out-of-contract payload must be rejected with 422',
    ).toBe(422)

    const errorBody = (await invalid.json()) as {
      errors: ValidationError[]
    }

    const nameError = errorBody.errors.find((item) =>
      item.field.endsWith('name'),
    )
    const priceError = errorBody.errors.find((item) =>
      item.field.endsWith('base_price'),
    )

    expect(nameError, 'the 422 must flag the name').toBeDefined()
    expect(priceError, 'the 422 must flag the base price').toBeDefined()

    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/products/new')

    await page.getByLabel('Nombre').fill(`SA06 ${Date.now()}`)
    await page.getByLabel('Categoría').selectOption({ label: category.name })
    await page.getByLabel('Precio base (CUP)').fill('5.00')

    await page.route('**/api/v1/products/', async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue()
        return
      }

      await route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify(errorBody),
      })
    })

    await page.getByRole('button', { name: 'Crear producto' }).click()

    await expect(
      page.getByRole('alert').filter({ hasText: nameError?.message ?? '' }),
    ).toBeVisible()
    await expect(
      page.getByRole('alert').filter({ hasText: priceError?.message ?? '' }),
    ).toBeVisible()

    // `name` is the first field in the form order, so it takes the focus.
    await expect(page.getByLabel('Nombre')).toBeFocused()
    await expect(page).toHaveURL(/\/products\/new$/)
  })
})
