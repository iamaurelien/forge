#!/usr/bin/env bash
# Shared helpers for deploy.sh. Sourced, not executed.

log() { printf '[forge] %s\n' "$*"; }
die() {
  printf '[forge] ERROR: %s\n' "$*" >&2
  exit 1
}

# The published port is fixed to 172.17.0.1:8792 in docker-compose.yml (Docker
# bridge gateway, as with Vroom); only HEALTH_URL overrides the health endpoint.
health_url() { printf '%s' "${HEALTH_URL:-http://172.17.0.1:8792/api/health}"; }

# Poll the health endpoint until it answers or HEALTH_TIMEOUT seconds have passed.
wait_healthy() {
  local timeout="${HEALTH_TIMEOUT:-60}" url deadline
  [[ "$timeout" =~ ^[1-9][0-9]*$ ]] || die "HEALTH_TIMEOUT must be a positive integer"
  url="$(health_url)"
  deadline=$((SECONDS + timeout))
  while ((SECONDS < deadline)); do
    if curl -fsS --max-time 3 "$url" >/dev/null 2>&1; then
      log "healthy ($url)"
      return 0
    fi
    sleep 1
  done
  log "no healthy answer from $url within ${timeout}s; last container logs:"
  docker compose logs --tail 30 forge >&2 || true
  return 1
}
