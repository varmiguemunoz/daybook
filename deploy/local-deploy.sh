#!/usr/bin/env bash
# Builds the production stack locally and checks that every container works. Run from the repo root.
set -u
cd "$(dirname "$0")/.."

COMPOSE_BASE=(-f docker-compose.prod.yml)
OVERRIDE="$(mktemp)"
trap 'rm -f "$OVERRIDE"' EXIT
FAILED=0

pass() { echo "  OK   $1"; }
fail() { echo "  FAIL $1"; FAILED=1; }

if ! docker info >/dev/null 2>&1; then echo "Docker is not running"; exit 1; fi

MONGO_URI="$(grep -E '^MONGODB_URI=' apps/api/.env | head -1 | cut -d= -f2- | sed -E 's#@(127\.0\.0\.1|localhost)#@host.docker.internal#')"
if [ -z "$MONGO_URI" ]; then echo "MONGODB_URI is missing in apps/api/.env"; exit 1; fi

if ! (echo > /dev/tcp/127.0.0.1/27017) 2>/dev/null; then
  echo "Starting local MongoDB..."
  docker compose up -d --wait mongo || { echo "MongoDB did not start"; exit 1; }
fi

cat > "$OVERRIDE" <<EOF
services:
  edge:
    environment:
      APP_DOMAIN: http://app.localhost
      API_DOMAIN: http://api.localhost
  api:
    extra_hosts:
      - 'host.docker.internal:host-gateway'
    environment:
      MONGODB_URI: "${MONGO_URI}"
      ALLOWED_ORIGINS: http://app.localhost
      PUBLIC_API_URL: http://api.localhost
      APP_URL: http://app.localhost
EOF

compose() { VITE_API_URL=http://api.localhost docker compose "${COMPOSE_BASE[@]}" -f "$OVERRIDE" --env-file apps/web/.env "$@"; }
api() { curl -s -o /dev/null -w '%{http_code}' -H 'Host: api.localhost' "http://127.0.0.1$1"; }

echo "1/4 Building and starting the stack..."
compose up -d --build --wait --wait-timeout 180 || { echo "The stack did not build or start; see the output above"; exit 1; }

echo "2/4 Containers"
for service in edge web api redis; do
  count="$(compose ps --status running -q "$service" | wc -l | tr -d ' ')"
  if [ "$count" -ge 1 ]; then pass "$service running x$count"; else fail "$service is not running"; fi
done
[ "$(compose ps --status running -q api | wc -l | tr -d ' ')" -ge 2 ] || fail "expected 2 api replicas"

echo "3/4 HTTP checks through the edge proxy"
[ "$(api /health)" = 200 ] && pass "api /health 200" || fail "api /health"
[ "$(api /ready)" = 200 ] && pass "api /ready 200 (mongo and redis)" || fail "api /ready"
[ "$(api /mcp)" = 401 ] && pass "mcp answers 401 without a token" || fail "mcp challenge"
[ "$(api /.well-known/oauth-protected-resource)" = 200 ] && pass "mcp metadata 200" || fail "mcp metadata"
web_code="$(curl -s -o /dev/null -w '%{http_code}' -H 'Host: app.localhost' http://127.0.0.1/)"
[ "$web_code" = 200 ] && pass "web 200" || fail "web (got $web_code)"

echo "4/4 Replica failure"
victim="$(compose ps -q api | head -1)"
docker stop "$victim" >/dev/null
sleep 2
ok=0; for _ in $(seq 1 10); do [ "$(api /health)" = 200 ] && ok=$((ok + 1)); done
[ "$ok" -eq 10 ] && pass "10/10 requests served with one replica down" || fail "only $ok/10 requests served with one replica down"
docker start "$victim" >/dev/null

echo
if [ "$FAILED" -eq 0 ]; then echo "ALL CHECKS PASSED"; else echo "SOME CHECKS FAILED (see logs: docker compose -f docker-compose.prod.yml logs)"; fi
echo "Open http://app.localhost to try the app. Stop with: docker compose -f docker-compose.prod.yml down"
exit "$FAILED"
