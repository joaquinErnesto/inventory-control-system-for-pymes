import { expect, test } from '@playwright/test'
import {
  ADMIN,
  apiLogin,
  createUser,
  deleteUser,
  type Credentials,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

/**
 * `B6` / `FR-USR-04`: the admin searches users with `GET /users/search/`.
 * The test creates a throwaway account so the seeded users stay untouched.
 */
test('B6: el admin busca usuarios desde la lista', async ({ page, request }) => {
  const adminToken = await apiLogin(request, ADMIN)
  const username = `busqueda_${Date.now()}`
  const credentials: Credentials = { username, password: 'Temporal123' }

  const user = await createUser(request, adminToken, {
    ...credentials,
    role: 'employee',
  })

  try {
    await loginAs(page, ADMIN, /\/panel$/)
    await page.goto('/users')

    await expect(page.getByRole('heading', { name: 'Usuarios' })).toBeVisible()

    await page
      .getByRole('searchbox', { name: 'Buscar usuarios' })
      .fill(username)

    const row = page.getByRole('row').filter({ hasText: username })

    await expect(row).toBeVisible()
    await expect(row.getByRole('cell').first()).toHaveText(username)
    await expect(
      page.getByRole('button', { name: 'Usuario' }),
    ).toHaveCount(0)
  } finally {
    await deleteUser(request, adminToken, user.id)
  }
})
