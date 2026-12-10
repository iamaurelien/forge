# Forge

Personal, mobile-first PWA for logging home workouts and tracking strength and conditioning progress.

Forge is a private, single-user workout log built for fast between-set entry on a phone — designed around simple home gear (jump rope, kettlebell, dumbbells) and backed by a single Neon Postgres table (`public.workouts`) plus a daily rollup view (`public.workout_daily`). Database access stays strictly on the server via Next.js Route Handlers and `@neondatabase/serverless`.

## Features

- **Fast daily logging** — log sets, reps, weight, duration, and notes in seconds, with recent exercises surfaced first and pre-filled from your last entry.
- **Calendar** — month view where days with at least one logged workout carry a check mark; tap a day to see its workouts.
- **Grouped history** — review sessions by date with daily totals, exercise filtering, inline editing, and confirmed deletion.
- **Progress stats** — weekly volume, sessions per week against your weekly target, reps by exercise, active streak, and personal records.
- **Installable PWA** — responsive mobile-first layout, web app manifest, and a safe static-shell service worker that never caches `/api/*`.
- **Single-user protection** — optional passcode gate (`APP_PASSWORD`) with HMAC-signed `HttpOnly` cookies, rate-limited sign-in, and `Cache-Control: no-store` on API responses.
- **Built-in demo mode** — run locally or capture screenshots with synthetic workout data (`npm run dev:mock`) without a database or real health records.

## License

Forge is released under the [PolyForm Noncommercial License 1.0.0](LICENSE) (see also the `Required Notice` at the top of that file). This is **source-available**, not [OSI](https://opensource.org/osd) open source: you may use, modify, and share it for personal and other noncommercial purposes. **Commercial use** (including resale and paid hosting) requires a separate license from the copyright holder.

## Requirements

- **Node.js 24** (recommended) or Node.js 20+
- A [Neon Postgres](https://neon.tech) database for persistent storage (optional for local demo mode)

## Quick start (demo mode, no database required)

```sh
npm install
npm run dev:mock
```

Open **http://localhost:3000**. Demo mode starts with synthetic in-memory workouts so you can test logging, editing, deleting, and charts without connecting a database.

To inspect empty states:

```sh
MOCK_EMPTY=1 npm run dev:mock
```

## Connecting Neon Postgres

1. Apply [`db/schema.sql`](db/schema.sql) on your Neon database (creates `public.workouts` and `public.workout_daily` without touching existing rows).
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL` (server-side only, never committed):

```sh
cp .env.example .env.local
# Edit .env.local with your Neon connection string and optional APP_PASSWORD / SESSION_SECRET
npm run dev
```

## Scripts

| Script                 | Role                                                                  |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run dev`          | Start Next.js in development mode against `DATABASE_URL`              |
| `npm run dev:mock`     | Start Next.js in demo mode (`DEMO_MODE=1`) with synthetic fixtures    |
| `npm run build`        | Production Next.js build                                              |
| `npm start`            | Start the compiled production server                                  |
| `npm test`             | Run Vitest unit/API tests and service-worker safety checks            |
| `npm run typecheck`    | Run TypeScript (`tsc --noEmit`)                                       |
| `npm run lint`         | Run Biome checks (`biome check .`)                                    |
| `docker compose up -d` | Run production Forge in Docker (see [docs/DEPLOY.md](docs/DEPLOY.md)) |
| `npm run format`       | Format code with Biome                                                |

## Configuration

Copy [`.env.example`](.env.example). Key variables:

- `DATABASE_URL` — Neon Postgres connection string (server-only; required unless `DEMO_MODE=1`).
- `DEMO_MODE` — set to `1` to use synthetic in-memory fixtures instead of Postgres.
- `APP_PASSWORD` / `SESSION_SECRET` — enables single-user sign-in with signed `HttpOnly` session cookies.
- `NEXT_PUBLIC_LOCALE` / `NEXT_PUBLIC_TIME_ZONE` — UI date/number formatting (defaults `en-US` and `UTC`).
- `NEXT_PUBLIC_DEFAULT_UNITS` / `NEXT_PUBLIC_DEFAULT_WEEKLY_GOAL` — default display unit (`kg` or `lb`) and weekly target.

## Security

- `DATABASE_URL` is read strictly on the server and never bundled into client code or returned by API routes.
- When `APP_PASSWORD` is configured, every `/api/*` data endpoint requires a valid signed session cookie (`401` otherwise) and returns `Cache-Control: no-store`.
- Strict security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) are sent on every response.
- The service worker caches only static shell assets and never intercepts `/api/*` or `/_next/data/*`.
- `.env` and `.env.local` are git-ignored. Never commit secrets, connection strings, or real health exports.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — system design, data model, and threat model
- [docs/DEPLOY.md](docs/DEPLOY.md) — deploying with Docker + Caddy (same process as Vroom/Flaps) on Neon Postgres
- [CHANGELOG.md](CHANGELOG.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)
- [SECURITY.md](SECURITY.md)
