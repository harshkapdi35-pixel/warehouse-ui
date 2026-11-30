# Warehouse Management UI

React + TypeScript frontend for the Warehouse Management System take-home.

**Supported Node.js:** 20+

## Repositories

- UI (this repo): warehouse-ui
- API: [warehouse-api](https://github.com/harshkapdi35-pixel/warehouse-api) — see that README for migrate/seed/runserver

## Features

- Login with JWT
- 5×5 warehouse map (green free / red occupied / blue A1) with text labels
- Load / unload for technicians and admins
- Shuttle status page
- Auditor dashboard with 7-day occupancy chart
- Admin user management
- Polls the map/dashboard about every 4 seconds
- Mobile-responsive layout (MUI)

## Local setup

```bash
npm install
copy .env.example .env   # Windows
# set VITE_API_BASE_URL to your API, e.g. http://127.0.0.1:8000

# Terminal 1 — API (from warehouse-api)
python manage.py runserver 127.0.0.1:8000 --noreload

# Terminal 2 — UI
npm start
```

Honours `HOST` and `PORT` (default `127.0.0.1:3000`).

API base URL resolution order: `VITE_API_BASE_URL` → `REACT_APP_API_BASE_URL` → `API_BASE_URL`.

## Demo usernames

| Role | Username |
| --- | --- |
| Admin | `demo_admin` |
| Auditor | `demo_auditor` |
| Technician | `demo_technician` |

Passwords come from `EVAL_*` env vars / submission form — never committed.

## Tests

```bash
# API and UI must already be running
set EVAL_TECHNICIAN_USERNAME=demo_technician
set EVAL_TECHNICIAN_PASSWORD=local-tech-pass-123
set UI_BASE_URL=http://127.0.0.1:3000
set PLAYWRIGHT_JSON_OUTPUT_FILE=playwright-results.json
npm test
```

Default command: `npm test` (Playwright, Chromium). No `webServer` block — the evaluator starts servers.

## Documentation

- [GUIDE.md](./GUIDE.md) — how APIs work, dependencies, and UI step-by-step flows
- [DESIGN.md](./DESIGN.md) — architecture, assumptions, trade-offs
- [AI_USAGE.md](./AI_USAGE.md) — AI assistance summary
- API setup: linked API repository README

## Hosted demo

- UI: https://harshkapdi35-pixel.github.io/warehouse-ui/
- Login: https://harshkapdi35-pixel.github.io/warehouse-ui/login
- API: see [SUBMISSION.md](../SUBMISSION.md) / Cloudflare tunnel or Render after verification
- Demo usernames: `demo_admin`, `demo_auditor`, `demo_technician` (passwords only in submission form)
