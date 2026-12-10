# Architecture

Forge is a single-user, mobile-first Progressive Web App for personal home workout tracking. It keeps the runtime and data model intentionally small so a single person can host it cheaply on their own machine (Docker + Caddy, the same process as Vroom and Flaps, backed by Neon Postgres) without sacrificing privacy or speed.

## 1. High-level layout

```text
Browser / Installed PWA (React 19 + Next.js App Router + Tailwind CSS + Recharts)
        │
        │  HTTPS JSON (same-origin, Cache-Control: no-store)
        ▼
Next.js Server (Route Handlers under src/app/api/*)
        ├── Auth gate (HMAC-SHA256 HttpOnly cookie when APP_PASSWORD is set)
        ├── Input validation & domain analytics (src/lib/validation.ts, src/lib/stats.ts)
        └── Repository abstraction (src/lib/workouts.ts)
                ├── Neon Postgres (@neondatabase/serverless, server-only)
                └── Demo store (synthetic in-memory fixtures when DEMO_MODE=1)
```

## 2. Data model

Forge uses a flat, single-table model in Postgres (`public.workouts`) and a read-only aggregation view (`public.workout_daily`), defined in [`db/schema.sql`](../db/schema.sql):

- **`public.workouts`**: one row per logged exercise entry (`id`, `performed_on`, `exercise`, `sets`, `reps`, `weight_kg`, `duration_sec`, `notes`, `created_at`).
- **`public.workout_daily`**: groups rows by `(performed_on, exercise)` to expose `total_reps` and `volume_kg`.

Design choices:

- Weights are always persisted canonically in kilograms (`weight_kg`). Switching to `lb` in Settings converts values purely in the presentation layer so historical records stay consistent.
- User preferences (display unit, weekly session target) live in browser `localStorage` with environment defaults (`NEXT_PUBLIC_DEFAULT_UNITS`, `NEXT_PUBLIC_DEFAULT_WEEKLY_GOAL`). This avoids schema sprawl and keeps the Neon database strictly limited to workout records.
- No automatic destructive migrations run at startup. Existing rows in `public.workouts` are never altered or deleted without an explicit user action.

## 3. Server-only data boundary

- `@neondatabase/serverless` is imported exclusively inside `src/lib/db.ts`.
- `DATABASE_URL` is read only on the server and never exposed via `NEXT_PUBLIC_*`, API payloads, or error messages.
- Database errors are logged server-side and surfaced to clients as generic, actionable JSON errors without leaking credentials or SQL internals.

## 4. Demo / mock mode

Setting `DEMO_MODE=1` (via `npm run dev:mock` or environment variables) switches the repository layer to an in-memory store pre-populated with synthetic home-training sessions (`src/lib/demo-store.ts`).

- Supports full create, update, delete, and live stats recomputation within the running process.
- Setting `MOCK_EMPTY=1` starts with an empty dataset to exercise empty states.
- Guarantees that local development, CI runs, and public screenshots never touch real health data or require Neon credentials.

## 5. Threat model & security

### Attack surface

- Publicly reachable HTTPS deployment (behind Caddy) holding personal health/fitness logs.
- Potential unauthorized read/write access to `/api/workouts` and `/api/stats`, brute-force password guessing, XSS/clickjacking, and stale caching of private data in intermediaries or the PWA service worker.

### Mitigations

1. **Single-user passcode gate**: When `APP_PASSWORD` is set (required with a random `SESSION_SECRET` of at least 32 characters in production), all `/api/workouts*` and `/api/stats` endpoints return `401 Unauthorized` unless a valid signed session cookie is present. The UI shows a sign-in gate before loading workout data.
2. **Session storage**: Sessions are stateless tokens signed with HMAC-SHA256 (`crypto.createHmac` + `crypto.timingSafeEqual`). Cookies are set with `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` (enabled by default in production; `COOKIE_SECURE=false` is intended only for local HTTP). Passcode verification also uses constant-time comparison over SHA-256 digests so lengths are not leaked.
3. **Rate limiting**: `/api/auth/login` tracks failed attempts per client IP in a sliding window and responds with `429 Too Many Requests` (`Retry-After`) when exceeded.
4. **Origin & content validation**: Mutating endpoints validate JSON payloads strictly (`sets > 0`, non-negative `reps`, `weightKg`, `durationSec`, valid `YYYY-MM-DD` date, bounded text lengths) and enforce same-origin checks when `Origin` is present.
5. **Security headers**: Configured globally in `next.config.ts`:
   - `Content-Security-Policy` (self-only scripts/styles/connections, no framing)
   - `X-Frame-Options: DENY`
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy` disabling unused browser sensors
6. **Cache isolation**: Every `/api/*` response sets `Cache-Control: no-store`. The service worker (`public/sw.js`) caches only static shell icons/manifest and explicitly returns without intercepting `/api/*`, `/_next/data/*`, or non-`GET` requests.

## 6. Testing strategy

- **Unit tests** (`Vitest`): input validation, unit conversion (`kg` ↔ `lb`), stats aggregation (weekly volume, sessions/week, active streak, personal records), HMAC session token signing/verification, and rate-limiter behavior.
- **Route handler integration tests**: invoke the real Next.js App Router handlers against the demo repository, covering CRUD lifecycle, validation errors, `Cache-Control: no-store`, and `401` enforcement when `APP_PASSWORD` is configured.
- **Service worker safety check**: executes `public/sw.js` in a sandboxed fake `ServiceWorkerGlobalScope` to assert that `/api/*` requests are never passed to `event.respondWith`.
