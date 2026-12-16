# Baracoa Inventory Control System

An inventory management platform for small and medium-sized businesses (PyMEs), built around physical inventory batches, stock movement traceability, and real-time sales reporting.

The repository contains the **backend MVP** (FastAPI + SQLAlchemy + MySQL) and the **web client** (Vite + React 19 + TypeScript), which consumes the API. The client covers the full scope of `SPEC.md`: POS and receipts, sales history, losses, the four reports, catalog management, inventory, users and profile.

---

## Repository layout

| Path | What it holds |
| --- | --- |
| `application/backend/` | FastAPI API, SQLAlchemy models, pytest suite and `openapi.json` |
| `application/frontend/` | React client, Vitest suite, Playwright E2E and contract tests |
| `application/docs/` | Screenshots of the real UI, architecture diagram and deployment guide |
| `docker-compose.yml` + `Dockerfile`s | Container stack for MySQL, API and nginx-served client |
| `database/` | Entity-relationship diagram |
| `stich/` | Visual references (mockups, never a data source) |
| `SPEC.md` / `SPEC.en.md` | Product requirements, gaps, traceability and acceptance criteria |

### Run the client

```bash
cd application/frontend
cp .env.example .env      # VITE_API_BASE_URL=http://localhost:8000/api/v1
npm install
npm run dev               # http://localhost:5173
```

Quality gates: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:coverage`, `npm run test:e2e` and `npm run build`. See `application/frontend/README.md` for details.

### Screenshots, walkthrough, architecture and deployment

- **Screenshots and walkthrough video** (captured from the running app against the seeded development database): [`docs/README.md`](docs/README.md) — screenshots in [`docs/screenshots`](docs/screenshots) and [`docs/walkthrough.webm`](docs/walkthrough.webm)
- **Architecture diagram and layer notes**: [`docs/architecture.md`](docs/architecture.md)
- **Deployment stack and environment variables**: [`docs/deployment.md`](docs/deployment.md) — `cp deploy.env.example .env && docker compose up -d --build`

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Language | Python 3.13 · TypeScript 5.9 |
| Framework | FastAPI · React 19 + React Router 7 |
| ORM | SQLAlchemy 2.x (Declarative Base) |
| Database | MySQL 8.x (PyMySQL driver) |
| Validation | Pydantic v2 · Zod |
| Server state | TanStack Query v5 |
| Authentication | OAuth2 Password Flow + JWT (`python-jose`) |
| Password Hashing | Bcrypt |
| Styling | Tailwind CSS v4 |
| Testing | Pytest + pytest-cov · Vitest + Testing Library + MSW · Playwright + axe |
| Config | python-dotenv · Vite env |

---

## Features

- **JWT authentication** with role-based access control (`admin` / `employee`).
- **Catalog management**: categories, products, suppliers, and customers, including search, sorting, and pagination helpers.
- **Batch-based inventory**: every stock arrival is a batch with its own cost, selling price, expiration date, and current quantity.
- **Sales processing** with automatic **FEFO/FIFO** stock deduction across batches.
- **Loss logging** for expired, damaged, stolen, or otherwise lost stock.
- **Full inventory transaction ledger** (`IN`, `OUT`, `LOSS`, `ADJUSTMENT`) with links to sales and losses.
- **Reports**: low stock, expiring inventory, sales performance, and per-batch audit trails.
- **User management**: admin-only accounts, admin password resets, self-service password change and debounced username search.
- **Standardized API responses**, centralized exception handlers, request logging, and CORS configuration.

---

## Project Structure

```text
application/
├── backend/
│   ├── app/
│   │   ├── main.py                 # Application entry point, middleware, health check
│   │   ├── config.py               # Environment loading and settings
│   │   ├── database.py             # SQLAlchemy engine, session, and Base
│   │   ├── security.py             # JWT creation/validation and role guards
│   │   ├── exceptions/             # Global exception handlers
│   │   ├── logging/                # Application logger
│   │   ├── models/                 # SQLAlchemy models (database schema)
│   │   ├── routers/                # HTTP endpoints by domain
│   │   ├── schemas/                # Pydantic request/response schemas and enums
│   │   ├── services/               # Business logic (sales, batches, losses)
│   │   └── utils/                  # Pagination and query sorting helpers
│   ├── scripts/
│   │   ├── seed_database.py        # Development data seeder
│   │   └── seeders/                # Per-entity seeders
│   ├── tests/                      # Unit and integration tests
│   ├── pytest.ini
│   └── requirements.txt
└── frontend/                       # React client (Vite, React 19, TypeScript)
    ├── src/                        # features, shared, routes, layouts
    ├── tests/                      # contract and static audit suites
    ├── e2e/                        # Playwright specs and fixtures
    └── README.md                   # client setup, scripts and E2E notes
```

---

## Data Model

The core schema is defined in `backend/app/models/core.py`:

- `User` — credentials, role, and audit links.
- `Category` — product taxonomy.
- `Supplier` — vendor records.
- `Customer` — consumer records.
- `Product` — global item definition, SKU/barcode, unit of measure, and minimum stock threshold.
- `InventoryBatch` — physical stock arrival with cost, selling price, expiration date, and remaining quantity.
- `Sale` / `SaleItem` — sales header and line items, each tied to a specific batch.
- `LossLog` — recorded stock losses with reason and quantity.
- `InventoryTransaction` — immutable ledger of every stock change.

---

## API Overview

All application routes are prefixed with `/api/v1`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/token` | Obtain a JWT access token |
| `GET` | `/` | API welcome message |
| `GET` | `/health/db` | Database connectivity check |
| `GET/POST` | `/categories` | List and create categories |
| `GET/PUT/DELETE` | `/categories/{category_id}` | Retrieve, update, delete a category |
| `GET/POST` | `/suppliers` | List and create suppliers |
| `GET` | `/suppliers/search/` | Search suppliers |
| `GET/PUT/DELETE` | `/suppliers/{supplier_id}` | Retrieve, update, delete a supplier |
| `GET/POST` | `/products` | List and create products |
| `GET` | `/products/search/` | Search products |
| `GET/PUT/DELETE` | `/products/{product_id}` | Retrieve, update, delete a product |
| `GET/POST` | `/customers` | List and create customers |
| `GET` | `/customers/search/` | Search customers |
| `GET/PUT/DELETE` | `/customers/{customer_id}` | Retrieve, update, delete a customer |
| `GET/POST` | `/users` | List and create users (admin only) |
| `GET` | `/users/me` | Current authenticated user |
| `GET` | `/users/search/` | Search users |
| `GET/PUT/DELETE` | `/users/{user_id}` | Retrieve, update, delete a user |
| `PUT` | `/users/me/password` | Change the authenticated user's own password |
| `PUT` | `/users/{user_id}/password` | Change a user password |
| `GET/POST` | `/batches` | List and register inventory batches |
| `GET/DELETE` | `/batches/{batch_id}` | Retrieve or delete a batch |
| `GET/POST` | `/sales` | List and process sales (FEFO/FIFO deduction) |
| `GET` | `/sales/{sale_id}` | Retrieve a sale with its items |
| `GET/POST` | `/losses` | List and register stock losses |
| `GET` | `/losses/{loss_id}` | Retrieve a loss record |
| `GET` | `/inventory-transactions` | List ledger transactions |
| `GET` | `/inventory-transactions/{transaction_id}` | Retrieve a transaction |
| `GET` | `/inventory-transactions/summary/overview` | Transaction summary |
| `GET` | `/inventory-transactions/today/activity` | Today's inventory activity |
| `GET` | `/reports/low-stock` | Products at or below minimum threshold |
| `GET` | `/reports/expiring-soon` | Batches nearing expiration |
| `GET` | `/reports/sales-performance` | Sales performance metrics |
| `GET` | `/reports/batch-audit/{batch_id}` | Full audit trail for a batch |

Interactive documentation is available at `/docs` and the OpenAPI schema at `/openapi.json` once the server is running.

---

## Getting Started

### Prerequisites

- Python 3.13+
- MySQL 8.x running and reachable
- A database created for the application (e.g. `inventory_db`)
- The server, the MySQL session and the client workstations using the `America/Havana` timezone; report and filter days are inclusive local calendar days and are never converted to UTC (`D-06`)

### 1. Install dependencies

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Linux / macOS
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure the environment

Copy the committed template and fill in real values:

```bash
cp .env.example .env
```

```env
DATABASE_URL=mysql+pymysql://<user>:<password>@<host>:<port>/<database>
SECRET_KEY=<long-random-secret>
CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

> `DATABASE_URL` and `SECRET_KEY` are required; the application raises an error at startup if either is missing. `.env` is ignored by git and real credentials must never be committed to version control.

For tests, copy `.env.test.example` to `.env.test`. `tests/conftest.py` loads it automatically and it must point to an isolated test database.

### 3. Run the API

```bash
uvicorn app.main:app --reload
```

Tables are created automatically on startup via the SQLAlchemy metadata. The API will be available at `http://127.0.0.1:8000`, with Swagger UI at `http://127.0.0.1:8000/docs`.

### 4. Seed development data (optional)

```bash
python scripts/seed_database.py
```

The seeder is idempotent: it populates users, categories, suppliers, customers, products, batches, sales, and loss logs while skipping records that already exist.

---

## Testing

The test suite lives in `backend/tests` and covers routers, services, schemas, security, utilities, exception handlers, and application startup. Each test runs against a clean database created and dropped by the `db` fixture.

```bash
cd backend
pytest
```

With coverage:

```bash
pytest --cov=app --cov-report=term-missing --cov-report=html
```

The HTML coverage report is generated in `backend/htmlcov/`.

---

## Response Format

Successful responses follow a consistent envelope defined in `backend/app/schemas/responses.py`:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

Errors are normalized by the global exception handlers, returning `success: false` with a `message` and, for validation failures, a list of field-level `errors`.

---

## Status

The MVP is feature-complete on both sides: the FastAPI backend with its pytest suite (521 tests) and the React client with its Vitest (117 files / 767 tests), contract, static-audit and Playwright (18 specs / 66 tests) suites. CI (`.github/workflows/frontend-quality.yml`) runs on GitHub Actions and passed on `master` (runs `49758716269` and `49767150038` after H-16, commit `4da7586`). Screenshots and a silent walkthrough recording (`docs/walkthrough.webm`), the architecture diagram and the Docker Compose deployment configuration are in `docs/`. The Phase 10 polish also includes the shared CSS motion system (`FR-UI-09`) and role-aware global keyboard shortcuts (`FR-UI-10`). Still pending: a public live demo (needs a host and credentials). No backend gaps remain open (`SPEC.md` §9).
