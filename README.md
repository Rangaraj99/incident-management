# Incident Management System

A full-stack incident tracker: React (Vite) frontend, Node.js/Express backend, SQLite
(better-sqlite3) storage. Built to a production engineering bar — migrations, a status
state machine, transactional writes, structured logging, a typed error taxonomy, rate
limiting, and a full test pyramid (unit, integration, E2E) — not a CRUD demo.

## Stack

- **Backend**: Node.js, Express, better-sqlite3, zod, pino, helmet, express-rate-limit
- **Frontend**: React 18, Vite, React Router, TanStack Query (React Query), axios
- **AI insights**: Anthropic Claude API (isolated behind a swappable provider function)
- **Tests**: Jest + Supertest (backend), Vitest + Testing Library (frontend), Playwright (E2E)

## Quickstart (under 5 minutes)

### Option A — Docker Compose (recommended, one command)

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000/api
- AI insights work only if you export an API key for the provider you want before
  running compose, e.g. `export ANTHROPIC_API_KEY=sk-ant-...` (default provider) or
  `export AI_PROVIDER=openai OPENAI_API_KEY=sk-...` — everything else works without it.

### Option B — Run locally with Node

Requires Node.js 20+.

```bash
# Backend
cd backend
cp .env.example .env
npm install
npm run dev          # http://localhost:4000

# Frontend (separate terminal)
cd frontend
cp .env.example .env
npm install
npm run dev           # http://localhost:5173
```

Open http://localhost:5173. The SQLite database file is created automatically at
`backend/data/incidents.db` on first run — no manual setup needed.

## Environment variables

### Backend (`backend/.env`)

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `4000` | HTTP port |
| `NODE_ENV` | `development` | `development` \| `test` \| `production` |
| `DB_PATH` | `./data/incidents.db` | SQLite file path, relative to `backend/` |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowlist |
| `LOG_LEVEL` | `info` | pino level |
| `AI_PROVIDER` | `anthropic` | `anthropic` \| `openai` — which LLM backs the AI insights endpoint |
| `AI_TIMEOUT_MS` | `8000` | Hard timeout on the LLM call, regardless of provider |
| `ANTHROPIC_API_KEY` | *(unset)* | Required only when `AI_PROVIDER=anthropic`. Without it, AI insights returns 503 instead of crashing |
| `ANTHROPIC_MODEL` | `claude-sonnet-5` | Model id passed to the Anthropic Messages API |
| `OPENAI_API_KEY` | *(unset)* | Required only when `AI_PROVIDER=openai` |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model id passed to the OpenAI Chat Completions API |
| `JWT_SECRET` | `dev-only-insecure-secret-change-me` | Signs auth tokens. The process refuses to start with the default value when `NODE_ENV=production` |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime (any [ms](https://github.com/vercel/ms) string) |

All variables are validated with zod at boot (`src/config.js`) — the process exits
immediately with a clear error if something required is malformed, rather than starting
in a broken state.

### Frontend (`frontend/.env`)

| Variable | Default |
|---|---|
| `VITE_API_BASE` | `http://localhost:4000/api` |

## Authentication & roles

Every `/api/incidents*` route requires a logged-in user. Sign up or log in to get a JWT,
then send it as `Authorization: Bearer <token>` on every request:

```bash
curl -X POST http://localhost:4000/api/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","password":"password123"}'
# => { "user": { "id": 1, "name": "...", "email": "...", "role": "admin" }, "token": "..." }

curl http://localhost:4000/api/incidents -H 'Authorization: Bearer <token>'
```

Two roles: **`member`** (default — can create incidents and move status) and **`admin`**
(also allowed to change severity via `PATCH /incidents/:id/severity`). The very first
account ever created becomes `admin` automatically; everyone after that is a `member`.
There's no user-management UI yet — promoting someone else to `admin` means updating the
`users` table directly (see [Known limitations](#known-limitations--what-id-improve-with-more-time)).

Tokens are stateless JWTs kept client-side (`localStorage`); logging out just discards the
token — there's no server-side revocation/refresh-token flow.

## API reference

Base URL: `/api`

### Auth (`/api/auth`, all public)

| Method | Path | Body | Success | Notes |
|---|---|---|---|---|
| `POST` | `/auth/signup` | `{ name, email, password }` | `201 { user, token }` | `409` on duplicate email; first-ever signup gets `role: "admin"` |
| `POST` | `/auth/login` | `{ email, password }` | `200 { user, token }` | `401` on unknown email or wrong password |
| `POST` | `/auth/logout` | — | `204` | Stateless — nothing to invalidate server-side |
| `GET` | `/auth/me` | — | `200` current user | Requires `Authorization: Bearer <token>`; `401` if missing/invalid/expired |

### Incidents (`/api/incidents`, all require `Authorization: Bearer <token>`)

| Method | Path | Body | Success | Notes |
|---|---|---|---|---|
| `POST` | `/incidents` | `{ title, description, severity }` | `201` incident (or `200` if replayed) | Optional `Idempotency-Key` header; a repeat with the same key returns the original incident instead of creating a duplicate. Stamps `created_by`/`updated_by` with the caller |
| `GET` | `/incidents` | — | `200 { data, page, pageSize, total }` | Query: `severity`, `status`, `page` (default 1), `pageSize` (default 20, max 100) |
| `GET` | `/incidents/:id` | — | `200` incident | `404` if not found; includes `created_by_name`/`updated_by_name` |
| `PATCH` | `/incidents/:id/status` | `{ status }` | `200` incident | `404` if not found, `409` if the transition is illegal (see state machine below) |
| `GET` | `/incidents/:id/status-history` | — | `200` array of `{ id, from_status, to_status, changed_at, changed_by_name }`, oldest first | `404` if not found; powers the "History" timeline on the incident detail page |
| `PATCH` | `/incidents/:id/severity` | `{ severity }` | `200` incident | **Admin only** — `403` for members. Manual reclassification (e.g. accepting an AI suggestion); no transition restrictions |
| `POST` | `/incidents/:id/ai-insights` | — | `200 { summary, suggestedSeverity, possibleRootCause }` | `503` if AI is unconfigured/unavailable/times out; `404` if incident not found |

| Method | Path | Success | Notes |
|---|---|---|---|
| `GET` | `/health` | `200 { status, db }` | Checks DB connectivity; public, no auth required |

All error responses share one shape: `{ "error": { "message": "...", "details": ... } }`.

### Status state machine

```
open ──────► in_progress ──────► resolved ──────► closed
  │              │                    │
  └──────────────┘◄───────────────────┘
  (closed is terminal — no outbound transitions)
```

| From | Allowed to |
|---|---|
| `open` | `in_progress`, `closed` |
| `in_progress` | `resolved`, `open` |
| `resolved` | `closed`, `in_progress` |
| `closed` | *(none — terminal)* |

Any other transition is rejected with `409 Conflict`. Setting a status to its current
value is a no-op that returns `200` without changing `updated_at`.

### Rate limiting

Write endpoints (`POST`/`PATCH`, including AI insights) are limited to 30 requests per
minute per IP, returning `429` beyond that. `POST /auth/signup` and `POST /auth/login` have
their own stricter limit (10 requests per 5 minutes per IP) to blunt credential stuffing
and signup spam.

## Running tests

```bash
# Backend: 110 unit + integration tests (Jest + Supertest, temp/in-memory SQLite)
cd backend
npm test

# Frontend: unit/component tests (Vitest + Testing Library)
cd frontend
npm test

# End-to-end (Playwright) — auto-starts both servers if they aren't already running
cd frontend
npx playwright install --with-deps chromium   # first time only
npm run e2e
```

CI (`.github/workflows/ci.yml`) runs all three, plus lint and a production frontend
build, on every push and pull request.

## Project structure

```
incident-management/
├── backend/
│   ├── migrations/            # numbered SQL migrations + a runner (_migrations table)
│   ├── src/
│   │   ├── config.js          # zod env validation, fail-fast boot
│   │   ├── db/                # connection + migration runner
│   │   ├── errors/            # NotFoundError, ValidationError, ConflictError, Unauthorized/Forbidden
│   │   ├── domain/            # status state machine
│   │   ├── validators/        # zod request schemas (incidents + auth)
│   │   ├── services/          # business logic, transactions, pagination, auth (bcrypt + JWT)
│   │   ├── controllers/       # thin HTTP glue, no business logic
│   │   ├── routes/
│   │   ├── middleware/        # error handler, rate limiter, asyncHandler, requireAuth/requireAdmin
│   │   ├── ai/                # isolated AI insights (provider-swappable)
│   │   └── app.js
│   └── tests/{unit,integration}/
├── frontend/
│   ├── src/
│   │   ├── api/                # axios client (attaches the bearer token), incidents + auth API
│   │   ├── context/             # AuthContext (login/signup/logout, current user)
│   │   ├── hooks/               # React Query wrappers (queries + mutations)
│   │   ├── components/          # small, single-responsibility (incl. ProtectedRoute)
│   │   ├── pages/                # incl. LoginPage / SignupPage
│   │   ├── utils/
│   │   └── styles/               # Orpheus brand theme tokens
│   ├── tests/                   # Vitest + Testing Library
│   └── e2e/                     # Playwright
└── docker-compose.yml
```

## AI insights feature

`POST /api/incidents/:id/ai-insights` calls an LLM with the incident's title/description
and asks for strict JSON: `{ summary, suggestedSeverity, possibleRootCause }`.

**Both Anthropic (Claude) and OpenAI (ChatGPT) are supported** — set `AI_PROVIDER=anthropic`
or `AI_PROVIDER=openai` in `backend/.env` and provide the matching key
(`ANTHROPIC_API_KEY` or `OPENAI_API_KEY`). Only the active provider's key is required;
the other can stay blank.

Isolation guarantees:
- A missing API key, network failure, timeout, or malformed/off-schema LLM response all
  normalize to a single `AiUnavailableError` (`503`) — none of them can crash the process
  or affect any other endpoint (`backend/src/ai/insightsService.js`).
- The HTTP call has a hard timeout (`AI_TIMEOUT_MS`, default 8s) via `AbortController`,
  enforced identically for both providers.
- Each provider is a single function with the same signature
  (`callAnthropic`/`callOpenAI` in `backend/src/ai/providers/`), registered in one map
  in `insightsService.js`. Adding a third provider (Gemini, a local model, etc.) means
  writing one new file with that signature and adding one line to the map — no other
  code changes, and `AI_PROVIDER` picks it up immediately.
- The frontend never applies the suggested severity automatically. It's shown in a
  clearly labeled "AI Suggestions" box with an explicit "Accept suggestion" button that
  calls `PATCH /incidents/:id/severity` only when the user clicks it — and only admins see
  that button, since severity changes are admin-only (see [Authentication & roles](#authentication--roles)).
