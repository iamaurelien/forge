# Deployment

Forge uses the same self-hosted process as its sibling projects **Vroom** and **Flaps**:
one Docker container (Node 24, Next.js standalone output) listening on the Docker
bridge gateway (`172.17.0.1:8792`, reachable only from local containers) behind an HTTPS reverse proxy (Caddy), configured by a git-ignored
`.env` (mode `600`), updated and rolled back with `deploy/deploy.sh`. There is no
Cloudflare/Vercel/serverless deployment: the app runs on your own host.

Workout data lives in **Neon Postgres** (`@neondatabase/serverless`, server-only via
`DATABASE_URL`) — nothing is stored in the container, so the filesystem is read-only and
there is no local database to back up. Use Neon's own backup/point-in-time restore.

## 1. Prerequisites

- Docker Engine with the Compose v2 plugin (`docker compose`).
- A domain pointing at the host, served over HTTPS by a reverse proxy already running
  there (Caddy recommended: automatic Let's Encrypt certificates). Forge does not
  terminate TLS itself; your proxy does.
- A Neon project/database with [`db/schema.sql`](../db/schema.sql) applied once
  (idempotent: `create table if not exists` + `create or replace view`).

## 2. Configure

```bash
git clone https://github.com/iamaurelien/forge.git
cd forge
cp .env.example .env
chmod 600 .env   # holds DATABASE_URL and other secrets: readable by you only
```

Edit `.env` (every variable is documented in [.env.example](../.env.example)):

| Variable         | Value for a public installation                                                       |
| ---------------- | ------------------------------------------------------------------------------------- |
| `DATABASE_URL`   | Neon pooled connection string (`postgresql://.../?sslmode=require`), server-side only |
| `APP_PASSWORD`   | Strong single-user passcode; without it every page/API route is public                |
| `SESSION_SECRET` | `openssl rand -hex 32` (required when `APP_PASSWORD` is set)                          |
| `COOKIE_SECURE`  | `true` (or remove it: defaults to `true` in production)                               |
| `DEMO_MODE`      | `0` (unset) — never `1` in a real installation                                        |

`docker-compose.yml` sets `NODE_ENV`, `HOSTNAME` and `PORT` for the container; keep the
`.env.example` values for the others.

## 3. Reverse proxy (Caddy)

Default layout — Caddy in Docker on the same host (the Vroom setup): Forge binds the
Docker bridge gateway (`172.17.0.1`, the `docker0` address — confirm with
`ip -4 addr show docker0`), and Caddy reaches it via `host.docker.internal:8792`
(the Caddy service needs `extra_hosts: ["host.docker.internal:host-gateway"]`, as in
the existing telemetry/Vroom Caddy):

```caddyfile
forge.example.com {
	reverse_proxy host.docker.internal:8792
}
```

If your Caddy runs on the host instead, keep the compose port on `127.0.0.1:8792` and
point `reverse_proxy` at `127.0.0.1:8792`. Reload Caddy after adding the block
(`sudo systemctl reload caddy`, or recreate the Caddy container), keeping any existing
sites untouched — Vroom's site on the same Caddy keeps working unchanged.

### DuckDNS (dynamic DNS, as used by Vroom)

Vroom is reachable as `<name>.duckdns.org`: the subdomain lives on your DuckDNS
account and its A record points at this server's public IP, so Caddy can get a
certificate for it and your phone can reach it from anywhere. Forge gets its own
subdomain on the same account (for example `forge-<you>.duckdns.org`):

1. On [duckdns.org](https://www.duckdns.org), add the subdomain and set its current
   public IP (the same IP as your existing DuckDNS name — the server's IP does not
   change, so no updater script is needed; if the IP ever changes, update the record
   there or run DuckDNS's one-line update command).
2. Add the Caddy site block above for that hostname and reload Caddy.
3. Open `https://<your-forge-subdomain>.duckdns.org`, sign in, install the PWA.

Alternative — Caddy itself in a container: join the proxy's Docker network from a
`docker-compose.override.yml` and point Caddy at `forge:8792` instead:

```yaml
services:
  forge:
    networks: [proxy]

networks:
  proxy:
    external: true # name of the existing proxy network
```

## 4. Build and start

```bash
docker compose build
docker compose up -d
curl -fsS http://172.17.0.1:8792/api/health
# Expected: {"ok":true,"mode":"neon","authRequired":true}
```

Open `https://forge.example.com`, sign in with `APP_PASSWORD`, and install the PWA to
your home screen (Share → Add to Home Screen on iOS, Install app in Chrome on Android).

## 5. Update and rollback

```bash
deploy/deploy.sh            # git pull --ff-only (main), build, restart, wait for /api/health
deploy/deploy.sh status     # image ids, container state, health
deploy/deploy.sh rollback   # re-run the previous image (<forge>:previous)
```

The script keeps the last healthy image as `:last-good` and the one before it as
`:previous`; a failed build leaves the running container untouched, and a failed deploy
prints the rollback command. Rollback never touches Neon data; if a deploy changed the
schema (migrations are forward-only), restore the database from a Neon backup.

## 6. Backup

Data is in Neon, not in a local file: rely on Neon's point-in-time restore, or export
when you want an offline copy your own machine owns:

```bash
pg_dump "$DATABASE_URL" > "forge-backup-$(date +%F).sql"   # keep it private, off this disk
```

Never commit `.env` or a database dump: both are git-ignored, and real health data
does not belong in the public repository.

## 7. Troubleshooting

- `docker compose logs -f forge` — startup errors (missing `DATABASE_URL`, bad env).
- `502` from Caddy — the container is not on the expected network/port; check
  `curl -f http://172.17.0.1:8792/api/health` from the host first.
- Health endpoint reports `"mode":"demo"` — `DEMO_MODE=1` is set in `.env`; remove it.
- Login loops / insecure cookie — behind HTTPS, `COOKIE_SECURE` must be `true`.
- `deploy.sh` says `not main` — it only pulls from `main`; use `--no-pull` to deploy
  the current checkout.
- `permission denied` on the Docker socket — your user is not in the `docker` group
  (log out and back in after `sudo usermod -aG docker "$USER"`).

## 8. Security notes

- Never expose port `8792` on a public interface: loopback (or the shared proxy
  network) only, HTTPS in front.
- The container runs as the unprivileged `node` user with a read-only root filesystem,
  no capabilities and `no-new-privileges` — keep those settings in `docker-compose.yml`.
- Never commit `.env`: it is gitignored and holds the Neon connection string.
- Report vulnerabilities privately, see [SECURITY.md](../SECURITY.md).

## 9. Local development / demo (no Docker)

```bash
cp .env.example .env.local   # or run without any database:
npm ci
npm run dev:mock             # DEMO_MODE=1, synthetic in-memory data, http://localhost:3000
npm run dev                  # real Neon data via DATABASE_URL in .env.local
```
