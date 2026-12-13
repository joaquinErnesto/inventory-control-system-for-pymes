import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const BOOTSTRAP = [
  'from scripts import seed_database',
  'from app.database import Base, engine',
  'Base.metadata.create_all(bind=engine)',
  'seed_database.seed_database()',
].join('\n')

/**
 * The E2E suite runs against the dedicated `.env.test` database. Tables and
 * users are provisioned idempotently before the first test, per SPEC §8.3.
 */
export default function globalSetup(): void {
  const invocationDir = process.env.INIT_CWD ?? process.cwd()
  const backendDir = resolve(invocationDir, '../backend')
  const python =
    process.env.E2E_PYTHON ??
    resolve(
      backendDir,
      process.platform === 'win32'
        ? 'venv/Scripts/python.exe'
        : 'venv/bin/python',
    )

  execFileSync(python, ['-c', BOOTSTRAP], {
    cwd: backendDir,
    env: { ...process.env, ENV_FILE: '.env.test', PYTHONIOENCODING: 'utf-8' },
    stdio: 'inherit',
  })
}
