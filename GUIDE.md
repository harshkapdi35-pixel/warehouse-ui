# Warehouse WMS — API & UI Guide

This document explains **how the system works**, **which APIs depend on which**, and **how the UI walks through each role step by step**.

Base URL (local): `http://127.0.0.1:8000`  
UI (local): `http://127.0.0.1:3000`  
UI (hosted): `https://harshkapdi35-pixel.github.io/warehouse-ui/`

---

## 1. Big picture

We are solving one problem: **track pallets on a 5×5 warehouse floor and restrict actions by role**.

```text
Browser (React UI)
    |  HTTPS / JSON + JWT
    v
Django REST API
    |
    v
Database (SQLite locally / Postgres when hosted)
```

### Warehouse rules

- Grid columns **A–E**, rows **1–5** → codes like `B2`, `E5`.
- **A1** is the **transfer point** (pallets enter/leave here conceptually). It is **not** long-term storage.
- The other **24 cells** are storage. Each holds **at most one pallet**.
- **Load** = create a pallet and place it in a free storage cell (A1 → destination happens in one API call).
- **Unload** = remove that pallet from a cell (it leaves warehouse stock). No separate “clear A1” step.
- Operations complete **immediately** (no hardware animation).

### Roles

| Role | Can view map / shuttle | Load / unload | Auditor dashboard | Manage users |
| --- | --- | --- | --- | --- |
| Admin | Yes | Yes | Yes | Yes |
| Auditor | Yes | No | Yes | No |
| Technician | Yes | Yes | No | No |

---

## 2. Authentication model (everything hangs on this)

### How login works

1. UI/Postman calls `POST /api/auth/login/` with `username` + `password`.
2. API returns JWT tokens (`access`, `refresh`).
3. UI stores `access` in `localStorage` and sends it as:

```http
Authorization: Bearer <access>
```

4. UI then calls `GET /api/auth/me/` to learn `id`, `username`, and `role`.
5. That role decides which menu items and pages appear.

### Dependency

```text
Almost every API  ──depends on──>  Login (valid JWT)
Protected pages   ──depends on──>  Login + /api/auth/me/ (to know role)
```

**Exception:** `GET /health/` needs no auth (used by evaluators / uptime checks).

---

## 3. All APIs — what each one does

### 3.1 `GET /health/`

- **Who:** anyone (no token)
- **Does:** returns `{ "status": "ok" }` when the server is up
- **Depends on:** nothing
- **Used by:** evaluator readiness, manual smoke checks

### 3.2 `POST /api/auth/login/`

- **Who:** anyone
- **Body:** `{ "username": "...", "password": "..." }`
- **Does:** validates credentials; returns JWT `access` (+ `refresh`)
- **Depends on:** demo/seeded users existing in the database (`seed_demo`)
- **Used by:** Login page (first step for every session)

### 3.3 `GET /api/auth/me/`

- **Who:** any authenticated user
- **Does:** returns current user profile including `role`
- **Depends on:** Login token
- **Used by:** UI right after login, and on page refresh (to restore session)

### 3.4 `GET /api/warehouse/map/`

- **Who:** any authenticated user
- **Does:** returns all 25 locations + pallet details if occupied + summary counts
- **Depends on:** Login; warehouse locations seeded
- **Used by:** Warehouse Map page (also polled about every 4 seconds)

### 3.5 `POST /api/warehouse/load/`

- **Who:** technician, admin
- **Body example:**

```json
{
  "pallet_number": "PLT-9001",
  "barcode": "BC-9001",
  "product_name": "Widget X",
  "quantity": 10,
  "destination": "D4"
}
```

- **Does:**
  1. Validates destination is a known **non-A1** free cell
  2. Rejects duplicate pallet number / barcode
  3. Creates `Pallet`
  4. Attaches it to the location
  5. Updates today’s occupancy snapshot (for the dashboard chart)
- **Depends on:** Login + technician/admin role + map/locations existing + free destination
- **Used by:** Load dialog on the Map page

### 3.6 `POST /api/warehouse/unload/`

- **Who:** technician, admin
- **Body:** `{ "location": "D4" }`
- **Does:**
  1. Validates location is occupied storage (not A1, not empty)
  2. Detaches pallet from location
  3. Deletes pallet (stock left the warehouse)
  4. Updates today’s occupancy snapshot
- **Depends on:** Login + technician/admin role + a prior successful **Load** (or seeded occupied cell)
- **Used by:** Unload button in the location details dialog

### 3.7 `GET /api/shuttle/`

- **Who:** any authenticated user
- **Does:** returns shuttle identifier, status, battery %
- **Depends on:** Login + shuttle row seeded by `seed_demo`
- **Used by:** Shuttle page

### 3.8 `GET /api/dashboard/`

- **Who:** auditor, admin
- **Does:** current occupied/free counts, 7-day history chart data, list of current pallets
- **Depends on:** Login + auditor/admin role; history from seed + updates from Load/Unload
- **Used by:** Auditor Dashboard page (also polled ~every 4 seconds)

### 3.9 User admin APIs

#### `GET /api/users/`

- List all users
- **Depends on:** Login + **admin** role

#### `POST /api/users/`

- Create user (`username`, `password`, `role`, optional `email`)
- **Depends on:** Login + admin

#### `PATCH /api/users/<id>/`

- Update role / email / password
- **Depends on:** Login + admin; user id from list/create

#### `DELETE /api/users/<id>/`

- Soft-deactivate (`is_active = false`); cannot deactivate yourself
- **Depends on:** Login + admin; user id from list

---

## 4. API dependency map

### 4.1 Call-order dependencies

```mermaid
flowchart TD
  seed[seed_demo creates users locations shuttle history] --> login[POST /api/auth/login]
  login --> me[GET /api/auth/me]
  login --> map[GET /api/warehouse/map]
  login --> shuttle[GET /api/shuttle]
  login --> dash[GET /api/dashboard]
  login --> users[GET_POST /api/users]
  map --> load[POST /api/warehouse/load]
  load --> mapAfterLoad[GET map again to see red cell]
  mapAfterLoad --> unload[POST /api/warehouse/unload]
  unload --> mapAfterUnload[GET map again to see green cell]
  load --> dashUpdated[Dashboard history/counts update]
  unload --> dashUpdated
  users --> userDetail[PATCH_DELETE /api/users/id]
```

### 4.2 Plain-language dependency table

| API | Hard dependencies |
| --- | --- |
| `/health/` | None |
| `/api/auth/login/` | Users exist (seed) |
| `/api/auth/me/` | Valid JWT from login |
| `/api/warehouse/map/` | JWT + locations seeded |
| `/api/warehouse/load/` | JWT + tech/admin + free destination + unique pallet/barcode |
| `/api/warehouse/unload/` | JWT + tech/admin + occupied cell (usually after load/seed) |
| `/api/shuttle/` | JWT + shuttle seeded |
| `/api/dashboard/` | JWT + auditor/admin; richer after load/unload |
| `/api/users/` | JWT + admin |
| `/api/users/<id>/` | JWT + admin + known user id from list/create |

### 4.3 Data dependencies (backend side effects)

```text
Load  ──writes──> Pallet + Location.pallet + OccupancySnapshot(today)
Unload ──writes──> clears Location.pallet, deletes Pallet, updates OccupancySnapshot(today)
Map / Dashboard ──read──> those same tables
```

So: **Load/Unload change state; Map/Dashboard only display it.**

---

## 5. How the UI works — step by step

### 5.1 App startup / refresh

1. Browser opens the UI.
2. `AuthProvider` checks `localStorage` for a saved token.
3. If token exists → calls `GET /api/auth/me/`.
   - Success → user is logged in; go to Map.
   - Failure → clear token; show Login.
4. If no token → show Login.

### 5.2 Login (all roles)

1. User opens `/login`.
2. Enters username + password → clicks **Sign in**.
3. UI calls `POST /api/auth/login/`.
4. Saves `access` token.
5. Calls `GET /api/auth/me/` to get role.
6. Redirects to Warehouse Map (`/`).
7. Top bar shows `username (role)` and role-based menu:
   - Everyone: Warehouse Map, Shuttle, Logout
   - Auditor + Admin: Auditor Dashboard
   - Admin only: Users

### 5.3 Warehouse Map (everyone)

1. Page calls `GET /api/warehouse/map/`.
2. Renders 5×5 grid:
   - Green + “Free”
   - Red + “Occupied”
   - Blue + “Transfer” for A1
3. Polls the map about every **4 seconds** so another session’s changes appear quickly.
4. Summary text shows Occupied / Free counts.

#### Technician / Admin — Load

1. Click **Load**.
2. Fill pallet number, barcode, product name, quantity, destination (only free cells listed).
3. Submit → `POST /api/warehouse/load/`.
4. On success: success alert + map refresh → destination turns **Occupied**.

#### Technician / Admin — Unload

1. Click an **Occupied** cell.
2. Dialog shows pallet details.
3. Click **Unload** → `POST /api/warehouse/unload/`.
4. Cell becomes **Free**; pallet is gone from stock.

#### Auditor / any viewer

1. Can open occupied cells to **inspect** pallet details.
2. Cannot Load/Unload (buttons hidden; API would also reject).

### 5.4 Shuttle page (everyone)

1. Open **Shuttle** from the nav.
2. UI calls `GET /api/shuttle/`.
3. Shows identifier, status, battery % (read-only).

### 5.5 Auditor Dashboard (auditor + admin)

1. Open **Auditor Dashboard**.
2. UI calls `GET /api/dashboard/`.
3. Shows:
   - Current occupied / free / capacity
   - 7-day line chart (occupied vs free)
   - List of current pallets by location
4. Polls about every 4 seconds.
5. If you Load/Unload on the map (as admin), dashboard counts/history update after the next poll.

**Chart meaning:** each day is occupied/free **storage** cells (capacity 24). Seeded past days are sample history; today updates after each load/unload.

### 5.6 Users page (admin only)

1. Open **Users**.
2. UI calls `GET /api/users/`.
3. **Create user** → `POST /api/users/` with username, password, role, email.
4. **Edit** → `PATCH /api/users/<id>/` (optional new password, role change).
5. **Remove access** → `DELETE /api/users/<id>/` (deactivates; they can no longer log in).

---

## 6. End-to-end scenarios (recommended walkthrough)

### Scenario A — Technician stock movement

1. Login as `demo_technician`.
2. Open Map → note a free cell (e.g. `D4`).
3. Load a new pallet to `D4`.
4. Confirm cell is Occupied.
5. Open that cell → Unload.
6. Confirm cell is Free again.
7. Open Shuttle → confirm shuttle info shows.

**APIs used in order:** login → me → map → load → map → unload → map → shuttle

### Scenario B — Auditor inspection

1. Login as `demo_auditor`.
2. Map: inspect occupied cells (B2/C3/E5 if seeded).
3. Dashboard: check counts and 7-day chart.
4. Confirm no Load button / no Users menu.

**APIs used:** login → me → map → dashboard → shuttle (optional)

### Scenario C — Admin everything

1. Login as `demo_admin`.
2. Map: Load/Unload like technician.
3. Dashboard: view stats.
4. Users: create a technician, then deactivate them.
5. Logout; confirm deactivated user cannot login.

**APIs used:** login → me → map/load/unload → dashboard → users CRUD

---

## 7. UI page → API mapping cheat sheet

| UI screen / action | API called |
| --- | --- |
| App refresh with saved token | `GET /api/auth/me/` |
| Sign in | `POST /api/auth/login/` then `GET /api/auth/me/` |
| Warehouse Map view | `GET /api/warehouse/map/` (poll ~4s) |
| Load submit | `POST /api/warehouse/load/` |
| Unload click | `POST /api/warehouse/unload/` |
| Shuttle page | `GET /api/shuttle/` |
| Auditor Dashboard | `GET /api/dashboard/` (poll ~4s) |
| Users list | `GET /api/users/` |
| Create user | `POST /api/users/` |
| Edit user | `PATCH /api/users/<id>/` |
| Remove access | `DELETE /api/users/<id>/` |

---

## 8. Failure cases you should understand

| Situation | What happens |
| --- | --- |
| Wrong password | Login fails; stay on login page |
| Expired/invalid token | API returns 401; UI logs out |
| Technician opens `/users` URL | UI redirects home; API would return 403 |
| Load to occupied cell / A1 / duplicate barcode | API 400 with clear `detail` / field errors |
| Unload empty cell | API 400 |
| Admin deletes own account | API rejects |

---

## 9. One sentence mental model

**Login gives you a badge (JWT); your role on that badge decides which buttons you see; Load/Unload change the warehouse database; Map and Dashboard only read and display that state.**
