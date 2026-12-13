import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

type Channel = 'chrome' | 'chromium' | 'msedge'

const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 5174)
const API_PORT = Number(process.env.E2E_API_PORT ?? 8100)

const API_URL = `http://localhost:${API_PORT}/api/v1`
const WEB_URL = `http://localhost:${WEB_PORT}`

// Local Windows machines ship Edge; CI installs Playwright Chromium.
const BROWSER_CHANNEL =
  (process.env.PLAYWRIGHT_CHANNEL as Channel | undefined) ??
  (process.platform === 'win32' ? 'msedge' : undefined)

const PROJECT_DIR = process.cwd()
const BACKEND_PYTHON =
  process.env.E2E_PYTHON ??
  resolve(
    PROJECT_DIR,
    process.platform === 'win32'
      ? '../backend/venv/Scripts/python.exe'
      : '../backend/venv/bin/python',
  )

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: WEB_URL,
    channel: BROWSER_CHANNEL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      // Dedicated API on the `.env.test` database: never reuse a dev server.
      command: `"${BACKEND_PYTHON}" -m uvicorn app.main:app --port ${API_PORT}`,
      cwd: '../backend',
      env: {
        ENV_FILE: '.env.test',
        PYTHONIOENCODING: 'utf-8',
        CORS_ORIGINS: WEB_URL,
      },
      url: `${API_URL}/products/`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command:
        process.platform === 'win32'
          ? `npm.cmd run dev -- --port ${WEB_PORT} --strictPort`
          : `npm run dev -- --port ${WEB_PORT} --strictPort`,
      env: {
        VITE_API_BASE_URL: API_URL,
      },
      url: WEB_URL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
