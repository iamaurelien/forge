# Security policy

## Reporting a vulnerability

Please **do not** open a public GitHub issue for a security vulnerability.

Use [GitHub's private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing/privately-reporting-a-security-vulnerability) on this repository, or contact the maintainer privately.

Include enough detail to reproduce the issue. Do not attach production database URLs, session secrets, or private health records.

## Scope

In scope: the Forge web application, Next.js API route handlers, single-user passcode authentication and cookie signing, security headers, service worker caching boundaries, and documented deployment defaults.

Out of scope: Neon and Vercel platform security; leaked database credentials or app passwords on a deployment you control (rotate them immediately); physical access to an unlocked device already signed in.

## Security architecture summary

- **Server-only database access**: `@neondatabase/serverless` runs exclusively in server modules (`src/lib/db.ts`, `src/lib/workouts.ts`) invoked by Next.js Route Handlers. `DATABASE_URL` is never prefixed with `NEXT_PUBLIC_` and never sent to the browser.
- **Session storage**: When `APP_PASSWORD` is configured, Forge verifies the passcode with constant-time comparison and issues a stateless HMAC-SHA256 signed cookie (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production). No raw password is stored in the cookie.
- **Brute-force throttling**: `/api/auth/login` enforces a per-IP sliding-window rate limit before accepting further attempts.
- **No sensitive caching**: All `/api/*` responses include `Cache-Control: no-store`. The service worker explicitly bypasses `/api/*` and `/_next/data/*`.
- **Private data hygiene**: Workouts are personal health data. Keep `.env.local` out of git, enable `APP_PASSWORD` + `SESSION_SECRET` on any public URL, and use `DEMO_MODE=1` for screenshots and demos.
