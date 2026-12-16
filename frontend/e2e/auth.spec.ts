import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { ADMIN, EMPLOYEE, apiLogin } from './fixtures/api'
import { loginAs } from './fixtures/login'

const TOKEN_STORAGE_KEY = 'baracoa.token'
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8100/api/v1'

function readToken(page: Page): Promise<string | null> {
  return page.evaluate((key) => window.localStorage.getItem(key), TOKEN_STORAGE_KEY)
}

async function expectStatus(
  request: APIRequestContext,
  token: string,
  method: 'get' | 'post',
  path: string,
  status: number,
): Promise<void> {
  const response =
    method === 'get'
      ? await request.get(`${API_URL}${path}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      : await request.post(`${API_URL}${path}`, {
          headers: { Authorization: `Bearer ${token}` },
          data: {},
        })

  expect(response.status(), `${method.toUpperCase()} ${path}`).toBe(status)
}

test.describe('SA-02: sesión', () => {
  test('SA-02: el admin inicia sesión, recarga y la sesión sigue viva', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Panel' })).toBeVisible()

    const token = await readToken(page)

    expect(token).toEqual(expect.any(String))

    await page.reload()

    await expect(page).toHaveURL(/\/panel$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Panel' })).toBeVisible()
    expect(await readToken(page)).toBe(token)
  })

  test('SA-02: cerrar sesión limpia el token y vuelve al inicio de sesión', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.getByRole('button', { name: 'Cerrar sesión' }).click()

    await expect(page).toHaveURL(/\/login$/)
    expect(await readToken(page)).toBeNull()

    await page.goto('/panel')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('SA-02: el empleado inicia sesión y aterriza en su tablero', async ({
    page,
  }) => {
    await loginAs(page, EMPLOYEE, /\/operacion$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Operación' }),
    ).toBeVisible()
  })

  test('SA-02: un 401 en una petición de negocio expira la sesión', async ({
    page,
  }) => {
    await loginAs(page, ADMIN, /\/panel$/)

    await page.route('**/api/v1/reports/low-stock*', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Session expired' }),
      })
    })

    await page.goto('/reports/low-stock')

    await expect(page).toHaveURL(/\/login\?reason=expired$/)
    await expect(
      page.getByText('Tu sesión expiró. Inicia sesión de nuevo.'),
    ).toBeVisible()
    expect(await readToken(page)).toBeNull()
  })

  test('SA-02: un token inválido al arrancar redirige como sesión expirada', async ({
    page,
  }) => {
    await page.addInitScript((key) => {
      window.localStorage.setItem(key, 'not-a-valid-jwt')
    }, TOKEN_STORAGE_KEY)

    await page.goto('/panel')

    await expect(page).toHaveURL(/\/login\?reason=expired$/)
    await expect(
      page.getByText('Tu sesión expiró. Inicia sesión de nuevo.'),
    ).toBeVisible()
    expect(await readToken(page)).toBeNull()
  })
})

test.describe('SA-03: aislamiento por rol', () => {
  test('SA-03: el empleado es redirigido lejos de reportes, usuarios, recepción y escrituras', async ({
    page,
  }) => {
    await loginAs(page, EMPLOYEE, /\/operacion$/)

    for (const path of [
      '/reports',
      '/users',
      '/inventory/receive',
      '/products/new',
    ]) {
      await page.goto(path)
      await expect(page, `${path} must redirect the employee`).toHaveURL(
        /\/operacion$/,
      )
    }

    // The role-scoped navigation hides the admin-only entries.
    await expect(page.getByRole('link', { name: 'Reportes' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Usuarios' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Recepción' })).toHaveCount(0)
  })

  test('SA-03: el backend devuelve 403 real al empleado', async ({ request }) => {
    const employeeToken = await apiLogin(request, EMPLOYEE)

    await expectStatus(request, employeeToken, 'get', '/reports/low-stock', 403)
    await expectStatus(request, employeeToken, 'post', '/products/', 403)
  })

  test('SA-03: el admin sí accede a reportes y usuarios', async ({ page }) => {
    await loginAs(page, ADMIN, /\/panel$/)

    await page.goto('/reports')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Reportes' }),
    ).toBeVisible()

    await page.goto('/users')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Usuarios' }),
    ).toBeVisible()
  })
})
