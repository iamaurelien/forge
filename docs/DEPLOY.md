# Deployment

Forge is a Next.js 15.5 mobile-first PWA backed by **Neon Postgres** (`@neondatabase/serverless`, server-only via `DATABASE_URL`), with zero database credentials stored in git. It supports deployment on **Cloudflare Workers** (via `@opennextjs/cloudflare`), **Vercel**, or **self-hosted Node.js**.

> **Note:** Sibling project **Vroom** deploys self-hosted with Node.js + Docker/Caddy, **not** Cloudflare Workers. The Cloudflare Workers configuration in this repository is specific to Forge.

## 1. Prepare Neon Postgres

1. Create a Neon project and database (for example `forge`).
2. Run [`db/schema.sql`](../db/schema.sql) once in the Neon SQL Editor (or via `psql`). This uses `create table if not exists` and `create or replace view`, so existing rows in `public.workouts` are preserved.
3. Copy the pooled Postgres connection string (`postgresql://.../?sslmode=require`) from the Neon dashboard. Keep it private — never commit it to git or place it in client-side code.

## 2. Generate a session secret

Before deploying to a public URL, enable single-user passcode protection by generating a random 32-byte secret:

```sh
openssl rand -hex 32
```

Choose a strong `APP_PASSWORD` alongside this `SESSION_SECRET`.

## 3. Deploy to Cloudflare Workers (`@opennextjs/cloudflare`)

Forge is preconfigured with [`open-next.config.ts`](../open-next.config.ts) and [`wrangler.jsonc`](../wrangler.jsonc) (Worker name `forge`, `nodejs_compat` enabled).

1. **Authenticate Wrangler** with your Cloudflare account:

```sh
npx wrangler login
```

2. **Build and deploy the Worker** (uses `opennextjs-cloudflare build && opennextjs-cloudflare deploy`):

```sh
npm run deploy
```

> If you customize any build-time `NEXT_PUBLIC_*` variables (such as `NEXT_PUBLIC_TIME_ZONE` or `NEXT_PUBLIC_LOCALE`), export them in your shell or CI environment before running `npm run deploy`.

3. **Set runtime secrets** in Cloudflare (never add these values to `wrangler.jsonc` or git):

```sh
npx wrangler secret put DATABASE_URL
npx wrangler secret put APP_PASSWORD
npx wrangler secret put SESSION_SECRET
```

Optional non-secret runtime overrides (such as `SESSION_TTL_DAYS` or `COOKIE_SECURE`) can be configured in the Cloudflare Workers dashboard or via `wrangler secret put`. For local Worker previews (`npm run preview`), place temporary local values in `.dev.vars` (git-ignored) instead of committing them.

4. **Verify the health endpoint** on your `workers.dev` or custom domain URL:

```sh
curl -fsS https://forge.<your-subdomain>.workers.dev/api/health
# Expected: {"ok":true,"mode":"neon","authRequired":true}
```

5. Open the deployed URL on your phone, sign in with `APP_PASSWORD`, and install it to your home screen (**Share → Add to Home Screen** on iOS, or **Install app** in Chrome on Android).

## 4. Deploy to Vercel

1. Import the GitHub repository (`iamaurelien/forge` or your fork) in the [Vercel dashboard](https://vercel.com/new).
2. Keep the default **Next.js** framework preset (`npm run build`).
3. Configure **Environment Variables** in Vercel Project Settings (Production and Preview as needed):

| Variable                          | Required                          | Value                                                     |
| --------------------------------- | --------------------------------- | --------------------------------------------------------- |
| `DATABASE_URL`                    | Yes                               | Your Neon Postgres connection string (`?sslmode=require`) |
| `DEMO_MODE`                       | No                                | `0` (leave unset or `0` in production)                    |
| `APP_PASSWORD`                    | Recommended                       | Your private single-user passcode                         |
| `SESSION_SECRET`                  | Required if `APP_PASSWORD` is set | 64-character hex string from `openssl rand -hex 32`       |
| `SESSION_TTL_DAYS`                | No                                | `30` (default)                                            |
| `COOKIE_SECURE`                   | No                                | `true` (default in production)                            |
| `NEXT_PUBLIC_APP_NAME`            | No                                | `Forge`                                                   |
| `NEXT_PUBLIC_LOCALE`              | No                                | e.g. `en-US` or `fr-FR`                                   |
| `NEXT_PUBLIC_TIME_ZONE`           | No                                | e.g. `UTC` or `Europe/Paris`                              |
| `NEXT_PUBLIC_DEFAULT_UNITS`       | No                                | `kg` or `lb`                                              |
| `NEXT_PUBLIC_DEFAULT_WEEKLY_GOAL` | No                                | `4`                                                       |

4. Trigger a deploy and verify the health endpoint:

```sh
curl -fsS https://your-deployment.vercel.app/api/health
# Expected: {"ok":true,"mode":"neon","authRequired":true}
```

5. Open the deployed URL on your phone, sign in with `APP_PASSWORD`, and install it to your home screen (**Share → Add to Home Screen** on iOS, or **Install app** in Chrome on Android).

## 5. Self-hosting with Node.js

Forge can also run behind any HTTPS reverse proxy (Caddy, Nginx, Traefik) — similar to how Vroom runs self-hosted with Node.js and Docker/Caddy:

```sh
npm ci
cp .env.example .env.local
chmod 600 .env.local
# Edit .env.local with DATABASE_URL, APP_PASSWORD, and SESSION_SECRET
npm run build
npm start
```

Bind behind HTTPS so `COOKIE_SECURE=true` and PWA installation work reliably on mobile browsers.

## 6. Preview / demo deployment

To host a public demo without exposing any personal data, set `DEMO_MODE=1` and omit `DATABASE_URL` and `APP_PASSWORD`. All writes remain in ephemeral memory.
