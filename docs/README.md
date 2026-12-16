# Visual and operational documentation

This folder holds portfolio evidence captured from the running application. None
of it contains invented domain data: every screenshot and the walkthrough were
recorded against the development API backed by the seeded MySQL development
database (`inventory_control_db`).

## Screenshots

Twelve 1440×900 PNG captures in [`screenshots/`](screenshots), taken with
Playwright/Edge headless on 2026-12-16 after the final UI polish:

| File | Screen |
| --- | --- |
| `01-login.png` | Login |
| `02-panel-admin.png` | Admin dashboard (`/panel`) |
| `03-productos.png` | Products list |
| `04-inventario-lotes.png` | Inventory batches list |
| `05-pos.png` | Point of sale |
| `06-historial-ventas.png` | Sales history |
| `07-recibo.png` | Printable sale receipt |
| `08-perdidas.png` | Losses |
| `09-reportes.png` | Reports hub |
| `10-reporte-desempeno-ventas.png` | Sales performance report |
| `11-usuarios.png` | Users list |
| `12-perfil.png` | Profile |

## Walkthrough video

[`walkthrough.webm`](walkthrough.webm) is a silent WebM screen recording
(1280×720, ~5.3 MB) captured with Playwright/Edge on 2026-12-16. It shows the
real application flow: login, admin dashboard, the keyboard shortcuts dialog
(`?`), products, inventory batches, POS, sales history, receipt, losses,
reports, sales performance, users and profile. It has no narration, captions or
audio track.

## Architecture and deployment

- [`architecture.md`](architecture.md) — Mermaid architecture diagram and layer
  responsibilities for the React client, FastAPI backend and MySQL database.
- [`deployment.md`](deployment.md) — Docker Compose stack, environment variables
  and steps to run the stack locally or on a public host.

The live public demo URL remains pending a hosting target and credentials; no
URL is claimed until a real deployment exists.
