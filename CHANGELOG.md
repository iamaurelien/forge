# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Deployment aligned on the Vroom/Flaps process: self-hosted Docker container (Next.js standalone, `127.0.0.1:8792`) behind Caddy, with `deploy/deploy.sh` update/rollback/status. The Cloudflare Workers/OpenNext and Vercel paths were removed; no Cloudflare login is needed.

## [0.1.0] - 2026-12-10

### Added

- Initial MVP of Forge: mobile-first PWA for personal home workout tracking.
- **Calendar** screen (v0.1): month view where any day with at least one logged workout is highlighted with a check mark; tapping a day lists its workouts.
- **Today** screen with fast workout entry, recent exercise quick-picks pre-filled from your latest session, and today's log summary.
- **History** screen grouped by date with daily totals, exercise filtering, inline editing, and confirmed deletion.
- **Stats** screen with weekly volume, sessions per week vs. weekly goal, reps by exercise (Recharts), active streak, and personal records.
- **Settings** screen for weight units (`kg` / `lb`), weekly session goal, locale/time zone display, and connection/auth status.
- Server-only Neon Postgres integration (`@neondatabase/serverless`) targeting `public.workouts` and `public.workout_daily`, plus a built-in synthetic demo mode (`DEMO_MODE=1`, `MOCK_EMPTY=1`).
- Optional single-user passcode authentication (`APP_PASSWORD` + `SESSION_SECRET`) with HMAC-signed `HttpOnly` cookies, rate-limited login, and strict security headers.
- PWA web manifest, app icons, and a safe static-shell service worker verified by automated tests.

[Unreleased]: https://github.com/iamaurelien/forge/commits/main
[0.1.0]: https://github.com/iamaurelien/forge/releases/tag/v0.1.0
