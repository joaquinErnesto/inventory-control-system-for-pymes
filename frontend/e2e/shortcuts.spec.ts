import { expect, test } from '@playwright/test'
import { ADMIN, EMPLOYEE } from './fixtures/api'
import { loginAs } from './fixtures/login'

/**
 * `FR-UI-10`: global shortcuts in the authenticated shell. They open the
 * role-filtered help dialog on `?`, navigate with `g` + key, and never run on
 * login, POS, receipt, editable fields or while a dialog is open.
 */
test('FR-UI-10: el admin abre la ayuda con ? y navega con las secuencias g + tecla', async ({
  page,
}) => {
  await loginAs(page, ADMIN, /\/panel$/)
  await expect(
    page.getByRole('button', { name: 'Atajos de teclado' }),
  ).toBeVisible()

  await page.keyboard.press('?')

  const dialog = page.getByRole('dialog', { name: 'Atajos de teclado' })

  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Inicio (Panel)')).toBeVisible()
  await expect(dialog.getByText('Reportes')).toBeVisible()
  await expect(dialog.getByText('Usuarios')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await page.keyboard.press('g')
  await page.keyboard.press('s')
  await expect(page).toHaveURL(/\/pos$/)

  // POS uses its own layout: no shell shortcuts there.
  await page.keyboard.press('?')
  await expect(
    page.getByRole('dialog', { name: 'Atajos de teclado' }),
  ).toHaveCount(0)

  await page.goto('/panel')
  await page.getByRole('heading', { name: 'Panel' }).waitFor()

  for (const [key, path] of [
    ['v', /\/sales$/],
    ['l', /\/inventory\/batches$/],
    ['r', /\/reports$/],
    ['u', /\/users$/],
    ['p', /\/panel$/],
  ] as const) {
    await page.keyboard.press('g')
    await page.keyboard.press(key)
    await expect(page).toHaveURL(path)
  }
})

test('FR-UI-10: el empleado solo ve sus atajos y no navega a reportes ni usuarios', async ({
  page,
}) => {
  await page.goto('/login')
  await page.keyboard.press('?')
  await expect(
    page.getByRole('dialog', { name: 'Atajos de teclado' }),
  ).toHaveCount(0)

  await loginAs(page, EMPLOYEE, /\/operacion$/)
  await expect(
    page.getByRole('button', { name: 'Atajos de teclado' }),
  ).toBeVisible()

  await page.keyboard.press('?')

  const dialog = page.getByRole('dialog', { name: 'Atajos de teclado' })

  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Inicio (Operación)')).toBeVisible()
  await expect(dialog.getByText('Punto de venta')).toBeVisible()
  await expect(dialog.getByText('Ventas')).toBeVisible()
  await expect(dialog.getByText('Lotes')).toBeVisible()
  await expect(dialog.getByText('Reportes')).toHaveCount(0)
  await expect(dialog.getByText('Usuarios')).toHaveCount(0)

  await page.keyboard.press('?')
  await expect(dialog).toBeHidden()

  await page.keyboard.press('g')
  await page.keyboard.press('r')
  await expect(page).toHaveURL(/\/operacion$/)

  await page.keyboard.press('g')
  await page.keyboard.press('u')
  await expect(page).toHaveURL(/\/operacion$/)

  await page.keyboard.press('g')
  await page.keyboard.press('s')
  await expect(page).toHaveURL(/\/pos$/)
})
