# Architecture

Baracoa Inventario is a two-tier web application: a React 19 single-page client
consumes a FastAPI JSON API backed by MySQL 8. The diagram and notes below
describe the code that exists in `application/backend` and
`application/frontend`.

```mermaid
flowchart TB
  subgraph Browser["Browser (React 19 + TypeScript SPA)"]
    direction TB
    Router["Routes + guards<br/>RequireAuth · RequirePermission"]
    Layouts["Layouts<br/>AppLayout · PosLayout · PrintLayout · AuthLayout"]
    Features["Feature modules<br/>auth · dashboard · products · categories<br/>suppliers · customers · inventory · transactions<br/>sales · losses · reports · users · profile"]
    SharedUI["Shared UI & forms<br/>DataTable · Dialog · RHF + Zod fields"]
    State["Server state & API layer<br/>TanStack Query v5 · Axios instance"]
    Format["Formatting<br/>decimal.js · date-fns (es) · Intl"]
  end

  subgraph API["FastAPI backend — /api/v1"]
    direction TB
    Auth["JWT auth & role guards<br/>OAuth2 password flow · admin / employee"]
    Routers["11 routers"]
    Services["Domain services<br/>sales · losses · inventory batches"]
    Schemas["Pydantic schemas & global handlers<br/>{ success, message, data }"]
    ORM["SQLAlchemy 2 models"]
  end

  DB[("MySQL 8<br/>inventory_control_db<br/>inventory_control_test_db")]

  Router --> Layouts --> Features
  Features --> SharedUI
  Features --> State
  Features --> Format
  State -- "HTTP JSON + Bearer token" --> Auth
  Auth --> Routers --> Services --> ORM --> DB
  Routers --> Schemas
  Services --> Schemas

  Tests["Quality gates<br/>pytest · Vitest + MSW · contract tests vs openapi.json<br/>static no-fake-data audit · Playwright + axe · GitHub Actions"]
  Tests -.-> API
  Tests -.-> Browser
```

## Frontend

| Layer | Location | Responsibility |
| --- | --- | --- |
| Entry & providers | `frontend/src/app` | React Query client, auth provider, router. |
| Routes & guards | `frontend/src/routes` | 30 declared routes, lazy feature pages, `RequireAuth` and `RequirePermission` guards. |
| Layouts | `frontend/src/layouts` | Application shell (sidebar + topbar), POS shell, print-only receipt shell and auth shell. |
| Features | `frontend/src/features/*` | 13 isolated modules (`auth`, `dashboard`, `products`, `categories`, `suppliers`, `customers`, `inventory`, `transactions`, `sales`, `losses`, `reports`, `users`, `profile`). Each keeps its components, pages, hooks, services, mappers, validators and tests. Features never import from another feature. |
| Shared | `frontend/src/shared` | Single Axios instance (`api/http.ts`), auth storage and session, `DataTable`, dialogs, form fields, money/date helpers, query keys, permissions, Spanish enum labels, the shared CSS motion system (`FR-UI-09`) and role-aware global keyboard shortcuts (`FR-UI-10`). It never imports from features. |

Data flow in the client:

1. A page composes feature components and calls a feature hook.
2. The hook uses TanStack Query with keys from `shared/lib/queryKeys.ts`,
   including every filter and pagination parameter.
3. The feature service calls the shared Axios instance and returns DTOs.
4. The feature mapper turns DTOs into view models. Money uses `decimal.js`,
   dates use `date-fns` in `es`, and missing API values render as `—`.

A `401` from any request clears the token and query cache and redirects to
`/login?reason=expired`; there is no refresh token. Token state lives in
`localStorage` under `baracoa.token` and is validated on reload with
`GET /users/me`.

## Backend

| Layer | Location | Responsibility |
| --- | --- | --- |
| HTTP entry | `backend/app/main.py` | FastAPI app, CORS, request logging, exception handlers, `/health/db`, router mounting under `settings.API_PREFIX`. |
| Routers | `backend/app/routers` | 11 routers: `auth`, `categories`, `products`, `suppliers`, `users`, `inventory_batches`, `customers`, `sales`, `loss_logs`, `reports`, `inventory_transactions` (51 routes in `backend/openapi.json`). |
| Services | `backend/app/services` | Transactional domain logic for sales (batch deduction), losses and inventory batches. |
| Models | `backend/app/models/core.py` | 10 SQLAlchemy models: `User`, `Category`, `Supplier`, `Customer`, `Product`, `InventoryBatch`, `Sale`, `SaleItem`, `LossLog`, `InventoryTransaction`. |
| Schemas | `backend/app/schemas` | Pydantic v2 request/response models and role enums. |
| Security | `backend/app/security.py` | bcrypt password hashing, JWT creation/validation and role checks (`admin` / `employee`). |

Every response uses the normalized envelope `{ success, message, data }`.
Validation failures return field-level `errors`. The API is documented by the
generated OpenAPI snapshot at `backend/openapi.json`, which frontend contract
tests check.

## Data and stock rules

- Every stock arrival is an `InventoryBatch` with its own cost, selling price,
  expiration date and `current_quantity`.
- `ProductResponse.stock` is derived by the backend from the product's batches.
- Sales and losses update batch stock and append rows to the inventory
  transaction ledger inside the service transaction.
- E2E and backend tests use `inventory_control_test_db`; development uses
  `inventory_control_db` seeded by `backend/scripts/seed_database.py`.

## Deployment view

The two processes are independent:

- `backend`: `uvicorn app.main:app` (Python 3.13, `requirements.txt`) exposing
  `/api/v1` and reading `DATABASE_URL`, `SECRET_KEY` and `CORS_ORIGINS` from the
  environment or `.env`.
- `frontend`: `npm run build` emits static assets in `frontend/dist`; the build
  reads `VITE_API_BASE_URL` at build time.

See [deployment.md](deployment.md) for the configuration files and the
environment variables each side expects.

## Quality gates

| Gate | Where | Coverage |
| --- | --- | --- |
| Backend tests | `backend/tests` via `pytest` | API, services, permissions and stock flows (521 tests). |
| Frontend unit/component/integration | `frontend/src/**/*.test.ts(x)` via Vitest | 117 files / 767 tests, with coverage thresholds. |
| Contract tests | `frontend/tests/contract/openapi.contract.test.ts` | Frontend DTOs and routes against `backend/openapi.json` (48 tests). |
| Static audit | `frontend/tests/static/noFakeData.test.ts`, `frontend/tests/static/motion.test.ts` | Rejects invented domain arrays, prices and KPIs in `src/` and enforces the shared motion constraints. |
| End-to-end | `frontend/e2e` via Playwright | 18 specs / 66 tests against the real API and test database, including axe checks and shell shortcuts. |
| CI | `application/.github/workflows/frontend-quality.yml` | Install from lockfile, lint, typecheck, tests with coverage and build on `master` and pull requests. |
