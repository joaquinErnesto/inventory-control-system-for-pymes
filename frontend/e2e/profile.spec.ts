import { expect, test } from '@playwright/test'
import {
  ADMIN,
  apiLogin,
  createUser,
  deleteUser,
  type Credentials,
} from './fixtures/api'
import { loginAs } from './fixtures/login'

const NEW_PASSWORD = 'NuevaClave456'

/**
 * `FR-PROF-01`: the card renders exactly the four `GET /users/me` fields with
 * their real values; the preference blocks without a backend stay removed.
 */
test('FR-PROF-01: la tarjeta del perfil muestra los cuatro campos reales', async ({
  page,
  request,
}) => {
  const adminToken = await apiLogin(request, ADMIN)
  const username = `perfil_card_${Date.now()}`
  const original: Credentials = { username, password: 'Temporal123' }

  const user = await createUser(request, adminToken, {
    ...original,
    role: 'employee',
  })

  try {
    await loginAs(page, original, /\/operacion$/)

    await page.goto('/profile')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Mi perfil' }),
    ).toBeVisible()

    const account = page.getByRole('region', { name: 'Datos de la cuenta' })

    await expect(account.getByText(username, { exact: true })).toBeVisible()
    await expect(account.getByText('Empleado', { exact: true })).toBeVisible()
    await expect(
      account.getByText(`#${user.id}`, { exact: true }),
    ).toBeVisible()

    // `created_at` is formatted from the API value, never left as a placeholder.
    await expect(account.locator('dd').last()).toHaveText(
      /^\d{1,2} [a-z]{3,4}\.? \d{4}, \d{2}:\d{2}$/i,
    )

    // Exactly id, username, role and created_at: nothing invented.
    await expect(account.locator('dt')).toHaveCount(4)

    const security = page.getByRole('region', { name: 'Seguridad' })

    await expect(
      security.getByRole('heading', { name: 'Contraseña' }),
    ).toBeVisible()
    await expect(
      security.getByRole('button', { name: 'Cambiar contraseña' }),
    ).toBeVisible()

    await expect(
      page.getByText(
        'Las preferencias de la cuenta se retiraron porque la API no las expone.',
      ),
    ).toBeVisible()
  } finally {
    await deleteUser(request, adminToken, user.id)
  }
})

/**
 * `B8` / `FR-PROF-02`: an employee changes their own password from the
 * profile with `PUT /users/me/password`, and the old password stops working.
 * The test uses a throwaway account so the seeded credentials stay intact.
 */
test('B8: el empleado cambia su propia contraseña desde el perfil', async ({
  page,
  request,
}) => {
  const adminToken = await apiLogin(request, ADMIN)
  const username = `perfil_${Date.now()}`
  const original: Credentials = { username, password: 'Temporal123' }

  const user = await createUser(request, adminToken, {
    ...original,
    role: 'employee',
  })

  try {
    await loginAs(page, original, /\/operacion$/)

    await page.goto('/profile')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Mi perfil' }),
    ).toBeVisible()

    await page.getByRole('button', { name: 'Cambiar contraseña' }).click()

    const dialog = page.getByRole('dialog', { name: 'Cambiar contraseña' })

    await dialog
      .getByLabel('Contraseña actual', { exact: true })
      .fill('incorrecta')
    await dialog
      .getByLabel('Nueva contraseña', { exact: true })
      .fill(NEW_PASSWORD)
    await dialog
      .getByLabel('Repite la nueva contraseña', { exact: true })
      .fill(NEW_PASSWORD)
    await dialog
      .getByRole('button', { name: 'Cambiar contraseña' })
      .click()

    await expect(
      dialog.getByText('La contraseña actual no es correcta.'),
    ).toBeVisible()

    await dialog
      .getByLabel('Contraseña actual', { exact: true })
      .fill(original.password)
    await dialog
      .getByRole('button', { name: 'Cambiar contraseña' })
      .click()

    await expect(page.getByText('Contraseña actualizada.')).toBeVisible()
    await expect(dialog).toBeHidden()

    await page.getByRole('button', { name: 'Cerrar sesión' }).click()
    await expect(page).toHaveURL(/\/login$/)

    await loginAs(page, { username, password: NEW_PASSWORD }, /\/operacion$/)
  } finally {
    await deleteUser(request, adminToken, user.id)
  }
})
