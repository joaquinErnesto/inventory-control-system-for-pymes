import { expect, type Page } from '@playwright/test'
import type { Credentials } from './api'

/**
 * Signs in through the real form and waits for the role home redirect.
 * `FR-AUTH-01` defines admin → `/panel` and employee → `/operacion`.
 */
export async function loginAs(
  page: Page,
  credentials: Credentials,
  home: RegExp,
): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Usuario').fill(credentials.username)
  await page.getByLabel('Contraseña', { exact: true }).fill(credentials.password)
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page).toHaveURL(home)
}
