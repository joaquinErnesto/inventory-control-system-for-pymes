# Deployment configuration

The repository ships a three-service Docker Compose stack:

| Service | Image / build | Port | Notes |
| --- | --- | --- | --- |
| `db` | `mysql:8.0` | internal `3306` | Persistent volume `mysql_data`, `TZ=America/Havana`, healthcheck with `mysqladmin ping`. |
| `backend` | `backend/Dockerfile` (`python:3.13-slim`) | `${BACKEND_PORT:-8000}` → `8000` | FastAPI under `uvicorn`, tables created on startup, reads `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`. |
| `frontend` | `frontend/Dockerfile` (Node 22 build → `nginx:1.27-alpine`) | `${FRONTEND_PORT:-8080}` → `80` | Static SPA build with `VITE_API_BASE_URL`; nginx serves `index.html` for client routes. |

Files involved:

- `docker-compose.yml`, `deploy.env.example`
- `backend/Dockerfile`, `backend/.dockerignore`
- `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx.conf`

## Run locally with Docker

```bash
cd application
cp deploy.env.example .env        # replace every placeholder
docker compose up -d --build
```

Then:

- Frontend: http://localhost:8080
- API docs: http://localhost:8000/docs
- Seed development data (optional, idempotent):

```bash
docker compose exec backend python scripts/seed_database.py
```

`GET /api/v1/health/db` checks database connectivity. The API creates its
tables from the SQLAlchemy metadata on startup, so no separate migration step
is required for the MVP.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` | `db`, `backend` | Database credentials; never commit real values. |
| `SECRET_KEY` | `backend` | JWT signing key (HS256, 30-minute tokens, no refresh token). |
| `DATABASE_URL` | `backend` | Built by Compose as `mysql+pymysql://user:password@db:3306/database`. |
| `CORS_ORIGINS` | `backend` | Comma-separated browser origins allowed to call the API. |
| `VITE_API_BASE_URL` | `frontend` build | Browser-facing API base; baked into the static bundle, so rebuild after changing it. |
| `BACKEND_PORT`, `FRONTEND_PORT` | Compose | Host port mappings. |

## Deploying to a public host

1. Provision a VM or container platform with Docker Compose and a public
   domain, then copy the repository and create `.env` from
   `deploy.env.example` with strong unique secrets.
2. Set `VITE_API_BASE_URL=https://<api-host>/api/v1` and
   `CORS_ORIGINS=https://<app-host>`.
3. Put HTTPS in front of `frontend` (80) and `backend` (8000) with a reverse
   proxy or the platform's ingress; keep MySQL internal only.
4. Run `docker compose up -d --build` and check
   `GET https://<api-host>/api/v1/health/db` and the login screen.
5. Optionally seed demo data with
   `docker compose exec backend python scripts/seed_database.py`; change any
   seeded credentials before sharing the URL.

The token lives in browser `localStorage` (`baracoa.token`) and expires after
30 minutes; a `401` clears the session and redirects to
`/login?reason=expired`.

## Verification status

- `docker compose --env-file deploy.env.example config` parses the stack
  successfully.
- Docker image builds and a public deployment have **not** been executed yet in
  this environment (base images are not available locally and the network is
  too slow to pull them); a public demo URL is still pending a deployment
  target and credentials.
