# AI_USAGE

## Tools used

- Cursor agent (Composer) for scaffolding, implementation, documentation, and local verification guidance.

## Tasks supported

- Interpreting the take-home brief into a concrete architecture
- Django REST API (models, JWT auth, role permissions, seed command, evaluation.json)
- React + TypeScript UI (map, load/unload, shuttle, dashboard, users)
- Playwright E2E test and reporter configuration
- README / DESIGN documentation drafts

## How outputs were checked

- Ran `python manage.py migrate`, `seed_demo`, and `check`
- Smoke-tested login + warehouse map against a local runserver
- Installed and ran Playwright against the local UI/API
- Reviewed role gating on both API permission classes and UI routes

## Corrections / verification steps

- Ensured `SQLITE_PATH`, `EVAL_*`, Playwright JSON reporter, and no Playwright `webServer` match evaluator conventions
- Made `seed_demo` idempotent (update users/passwords; sample pallets only if empty)
- Confirmed colour is not the only map indicator (text status on each cell)

## Remaining uncertainty

- Exact free-tier behaviour of chosen hosts (cold start timing) may vary
- Evaluator environment details beyond the brief were not available; conventions from the brief were followed literally
