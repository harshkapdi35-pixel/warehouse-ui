# DESIGN

## Interpretation of the brief

Build a small but real warehouse management system: persistent API + database, role-aware React UI, reproducible demo seed, Playwright coverage, and a free hosted demo. Physical shuttle hardware and animations are out of scope; operations complete immediately.

## Architecture

```
React (Vite + MUI)  --JWT-->  Django REST Framework  -->  SQLite (local) / Postgres (hosted)
```

Two repositories keep evaluator conventions simple: API owns `manage.py` / migrations / seed; UI owns Playwright and primary docs.

### Data model

- **User** — Django custom user with `role` ∈ {admin, auditor, technician}
- **Location** — codes A1–E5; A1 flagged `is_transfer_point`; optional OneToOne to Pallet
- **Pallet** — number, barcode, product name, quantity (unique number/barcode)
- **Shuttle** — single row: identifier, status, battery %
- **OccupancySnapshot** — daily occupied/free counts for the auditor chart

### Important workflows

1. **Load** (technician/admin): validate free non-A1 destination → create pallet → attach to location → update today's occupancy snapshot.
2. **Unload** (technician/admin): validate occupied storage cell → detach and delete pallet (leaves warehouse stock via A1 conceptually; no separate tray-clear) → update snapshot.
3. **Map**: all roles; 4s polling; colour + text status; click occupied cell for pallet details.
4. **Dashboard** (auditor/admin): current counts, 7-day chart, pallet list.
5. **Users** (admin): create, reset password, assign role, soft-deactivate (`is_active=false`).

### Permissions

Enforced in DRF permission classes on every mutating endpoint. UI hides unavailable nav items but is not the security boundary.

### Historical chart definition

Each point is occupied/free **storage** cells (capacity 24) for that UTC calendar date. Seeded history for the previous six days is synthetic sample data. Today's value is recomputed after each load/unload and matches live map state.

## Assumptions

- One pallet per storage location; A1 never stores long-term inventory.
- Load is atomic: palletization at A1 + shuttle transfer are one successful API call.
- Unload deletes the pallet record (stock left the warehouse).
- Demo seed places three sample pallets only when storage is empty, so re-running seed does not duplicate stock.
- JWT access tokens last 12 hours (adequate for demo/evaluation).

## Validation and failure handling

- Duplicate pallet number/barcode rejected.
- Load to A1, unknown cell, or occupied cell rejected with clear errors.
- Unload from empty/A1 rejected.
- Admins cannot deactivate themselves.
- Frontend surfaces API `detail` messages in alerts/dialogs.

## Trade-offs / deferred

- No refresh-token rotation UI; logout clears local access token.
- Soft-delete users rather than hard delete to keep auditability simple.
- Single shuttle row; no multi-shuttle or battery simulation.
- Hosted free tiers may cold-start; documented rather than paid for uptime.
