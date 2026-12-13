# Baracoa Inventario — Frontend

React 19 + TypeScript frontend for the Baracoa inventory system. It consumes the FastAPI backend in `../backend` and follows the requirements in the repository `SPEC.md`.

## Requirements

- Node.js 22+
- Backend running at `http://localhost:8000` (see `../backend/README.md`)

## Setup

```bash
cp .env.example .env
npm install
npm run dev
```

`VITE_API_BASE_URL` is required. The app throws a clear error when it is missing.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server at `http://localhost:5173` |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Vitest (unit, component, integration) |
| `npm run test:coverage` | Vitest with coverage thresholds |
| `npm run test:e2e` | Playwright flows against the real API and the `.env.test` database |
| `npm run build` | Type-check and production build |
| `npm run preview` | Serve the production build |

## E2E

`npm run test:e2e` starts its own backend (`localhost:8100`, `ENV_FILE=.env.test`)
and Vite (`localhost:5174`), then runs `e2e/*.spec.ts`. The suite seeds the test
database idempotently before the first test; the MySQL container must be running.

- Browsers: CI installs Playwright Chromium; on Windows the suite uses the
  installed Microsoft Edge (`PLAYWRIGHT_CHANNEL` overrides it).
- `E2E_PYTHON` points to the backend virtualenv interpreter if it lives
  elsewhere than `../backend/venv`.
- E2E fixtures live in `e2e/fixtures/` and never import from `src/features`.

## Structure

```text
src/
├── app/          # providers and router
├── layouts/      # auth and application shells
├── routes/       # route table and guards
├── shared/       # api, auth, ui, lib, constants, styles, types
└── features/     # one folder per domain
```

Rules that matter while working here:

- Features import from `shared` and from themselves, never from another feature, `layouts` or `routes`.
- Pages compose; services are the only code that performs HTTP calls.
- No domain data is hardcoded. Missing API values render as `—`.
- UI copy is Spanish; code, types and comments are English.

## Authentication

- `POST /token` is sent as `application/x-www-form-urlencoded`.
- The token lives in `localStorage` under `baracoa.token`.
- Session redirects: `admin` → `/panel`, `employee` → `/operacion`.
- On reload, the token is validated with `GET /users/me` while a loading screen is shown. A `401` clears it and opens `/login?reason=expired`.
- Any other API `401` clears the token, the auth user and the query cache, then redirects to `/login?reason=expired`. There is no refresh token.
- "Cerrar sesión" clears the token, the auth user and the query cache, then navigates to `/login`.
- An authenticated user who opens `/login` is redirected to their role home (`/panel` or `/operacion`).

See `SPEC.md` §6.1 for the complete authentication requirements.
