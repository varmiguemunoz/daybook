#!/usr/bin/env bash
# One-command deploy of Daybook to a fresh Ubuntu/Debian VPS. Run it as root from the repo root.

# Redis and MongoDB are created and started on this server automatically; a MONGODB_URI is kept only when it is a MongoDB Atlas address (*.mongodb.net).
# Optional variables: APP_DOMAIN, API_DOMAIN, API_REPLICAS, MONGODB_URI, CLERK_SECRET_KEY, CLERK_PUBLISHABLE_KEY, CLERK_WEBHOOK_SIGNING_SECRET
set -euo pipefail
cd "$(dirname "$0")/.."

export APP_DOMAIN="${APP_DOMAIN:-app.sprintos.run}"
export API_DOMAIN="${API_DOMAIN:-api.sprintos.run}"
API_ENV=apps/api/.env
WEB_ENV=apps/web/.env
USE_MONGO_PROFILE=0

log() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
die() { printf '\033[31mError: %s\033[0m\n' "$1" >&2; exit 1; }

compose() {
  local profile=()
  case "$(env_get "$API_ENV" MONGODB_URI)" in *@mongo:27017/*) USE_MONGO_PROFILE=1 ;; esac
  if [ "$USE_MONGO_PROFILE" = 1 ]; then
    profile=(--profile mongo)
    MONGO_PASSWORD="$(env_get "$WEB_ENV" MONGO_PASSWORD)"; export MONGO_PASSWORD
  fi
  docker compose -f docker-compose.prod.yml --env-file "$WEB_ENV" "${profile[@]}" "$@"
}

env_get() { grep -E "^$2=" "$1" 2>/dev/null | head -1 | cut -d= -f2- || true; }

env_set() {
  local file="$1" key="$2" value="$3"
  touch "$file" && chmod 600 "$file"
  if grep -qE "^$key=" "$file"; then
    local tmp; tmp="$(mktemp)"
    awk -v k="$key" -v v="$value" 'BEGIN{FS=OFS="="} $1==k{print k "=" v; next} {print}' "$file" > "$tmp"
    cat "$tmp" > "$file" && rm -f "$tmp"
  else
    printf '%s=%s\n' "$key" "$value" >> "$file"
  fi
}

ask() {
  local file="$1" key="$2" prompt="$3" secret="${4:-0}" value
  value="${!key:-$(env_get "$file" "$key")}"
  if [ -n "$value" ]; then
    echo "  OK   $key already set"
  else
    [ -t 0 ] || die "$key is missing in $file (export it or run the script in a terminal)"
    if [ "$secret" = 1 ]; then read -r -s -p "$prompt: " value; echo; else read -r -p "$prompt: " value; fi
  fi
  [ -n "$value" ] || die "$key is required"
  env_set "$file" "$key" "$value"
}

install_docker() {
  command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1 && return
  log "Installing Docker"
  command -v curl >/dev/null 2>&1 || { apt-get update -qq && apt-get install -y -qq curl ca-certificates; }
  curl -fsSL https://get.docker.com | sh
  systemctl enable --now docker
}

open_firewall() {
  command -v ufw >/dev/null 2>&1 || return 0
  log "Opening ports 22, 80 and 443"
  ufw allow 22/tcp >/dev/null && ufw allow 80/tcp >/dev/null && ufw allow 443/tcp >/dev/null && ufw allow 443/udp >/dev/null
  ufw --force enable >/dev/null
}

check_dns() {
  log "Checking DNS"
  local server_ip; server_ip="$(curl -fsS https://api.ipify.org || true)"
  local ok=1 domain resolved
  for domain in "$APP_DOMAIN" "$API_DOMAIN"; do
    resolved="$(getent ahostsv4 "$domain" | awk 'NR==1{print $1}')"
    if [ "$resolved" = "$server_ip" ]; then echo "  OK   $domain -> $resolved"; else echo "  WARN $domain -> ${resolved:-nothing} (this server is $server_ip)"; ok=0; fi
  done
  [ "$ok" = 1 ] && return
  echo "Point both A records at $server_ip; Let's Encrypt cannot issue certificates until they resolve here."
  [ -t 0 ] || return 0
  read -r -p "Continue anyway? [y/N] " answer
  [ "$answer" = y ] || [ "$answer" = Y ] || exit 1
}

fill_publishable_key() {
  { [ -n "${CLERK_PUBLISHABLE_KEY:-}" ] || [ -n "$(env_get "$API_ENV" CLERK_PUBLISHABLE_KEY)" ]; } && return 0
  local web_key; web_key="$(env_get "$WEB_ENV" VITE_CLERK_PUBLISHABLE_KEY)"
  [ -z "$web_key" ] || env_set "$API_ENV" CLERK_PUBLISHABLE_KEY "$web_key"
  return 0
}

configure_env() {
  log "Configuring environment files"
  [ -f "$API_ENV" ] || cp apps/api/.env.example "$API_ENV"
  [ -f "$WEB_ENV" ] || cp apps/web/.env.example "$WEB_ENV"
  chmod 600 "$API_ENV" "$WEB_ENV"

  fill_publishable_key
  ask "$API_ENV" CLERK_SECRET_KEY "Clerk secret key (sk_live_...)" 1
  ask "$API_ENV" CLERK_PUBLISHABLE_KEY "Clerk publishable key (pk_live_...)"
  ask "$API_ENV" CLERK_WEBHOOK_SIGNING_SECRET "Clerk webhook signing secret (whsec_...)" 1
  configure_mongo

  env_set "$API_ENV" NODE_ENV production
  env_set "$API_ENV" PERSISTENCE mongo
  env_set "$API_ENV" ALLOWED_ORIGINS "https://$APP_DOMAIN,tauri://localhost,http://tauri.localhost"
  env_set "$API_ENV" PUBLIC_API_URL "https://$API_DOMAIN"
  env_set "$API_ENV" APP_URL "https://$APP_DOMAIN"
  env_set "$WEB_ENV" VITE_API_URL "https://$API_DOMAIN"
  env_set "$WEB_ENV" VITE_CLERK_PUBLISHABLE_KEY "$(env_get "$API_ENV" CLERK_PUBLISHABLE_KEY)"
}

is_atlas_uri() {
  local host="${1#*://}"
  host="${host##*@}"; host="${host%%[/?]*}"; host="${host%%,*}"
  case "$host" in *.mongodb.net|*.mongodb.net:*) return 0 ;; esac
  return 1
}

configure_mongo() {
  local current; current="${MONGODB_URI:-$(env_get "$API_ENV" MONGODB_URI)}"
  case "$current" in
    mongodb://*@mongo:27017/*) USE_MONGO_PROFILE=1; MONGO_PASSWORD="$(env_get "$WEB_ENV" MONGO_PASSWORD)"; export MONGO_PASSWORD; echo "  OK   MongoDB on this server"; return ;;
  esac
  if is_atlas_uri "$current"; then
    env_set "$API_ENV" MONGODB_URI "$current"
    echo "  OK   MongoDB Atlas (no local MongoDB, no automatic backups from this script)"
    return
  fi
  [ -z "$current" ] || echo "  WARN MONGODB_URI is not a MongoDB Atlas address; creating MongoDB on this server instead"

  local password; password="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)"
  env_set "$WEB_ENV" MONGO_PASSWORD "$password"
  env_set "$API_ENV" MONGODB_URI "mongodb://daybook:$password@mongo:27017/daybook?authSource=admin"
  USE_MONGO_PROFILE=1
  export MONGO_PASSWORD="$password"
}

BACKUP_FILE=/var/backups/daybook/latest.gz

backup() {
  mkdir -p "$(dirname "$BACKUP_FILE")"
  USE_MONGO_PROFILE=1
  MONGO_PASSWORD="$(env_get "$WEB_ENV" MONGO_PASSWORD)"; export MONGO_PASSWORD
  if compose exec -T mongo mongodump --archive --gzip -u daybook -p "$MONGO_PASSWORD" --authenticationDatabase admin > "$BACKUP_FILE.tmp" && [ -s "$BACKUP_FILE.tmp" ]; then
    mv "$BACKUP_FILE.tmp" "$BACKUP_FILE"
  else
    rm -f "$BACKUP_FILE.tmp"
    die "Backup failed; the previous backup was kept"
  fi
}

backup_if_due() {
  [ -z "$(find "$BACKUP_FILE" -mmin -4200 2>/dev/null)" ] && backup
  return 0
}

install_backups() {
  [ "$USE_MONGO_PROFILE" = 1 ] || return 0
  log "Scheduling a MongoDB backup every 3 days (only the latest is kept in $BACKUP_FILE)"
  printf '#!/bin/sh\nexec "%s/deploy/vps-deploy.sh" backup-if-due\n' "$PWD" > /etc/cron.daily/daybook-backup
  chmod +x /etc/cron.daily/daybook-backup
}

deploy() {
  [ "$(id -u)" = 0 ] || die "Run as root (or with sudo)"
  install_docker
  open_firewall
  check_dns
  configure_env
  export API_REPLICAS="${API_REPLICAS:-2}"

  log "Building and starting containers (first run takes a few minutes)"
  compose up -d --build --remove-orphans --wait --wait-timeout 300
  install_backups

  log "Waiting for https://$API_DOMAIN/ready"
  for _ in $(seq 1 40); do
    if curl -fsS "https://$API_DOMAIN/ready" >/dev/null 2>&1; then summary; return; fi
    sleep 5
  done
  compose ps
  die "The API did not answer on https://$API_DOMAIN/ready; check DNS and run: ./deploy/vps-deploy.sh logs"
}

summary() {
  log "Daybook is live"
  echo "  Web:  https://$APP_DOMAIN"
  echo "  API:  https://$API_DOMAIN"
  echo "  MCP:  https://$API_DOMAIN/mcp"
  echo
  echo "Pending in Clerk (Dashboard): add the production domains, create the webhook, and register https://$API_DOMAIN/mcp under Agents > MCP servers."
  echo "Update later with: git pull && ./deploy/vps-deploy.sh"
  [ "$USE_MONGO_PROFILE" = 1 ] && echo "MongoDB runs on this server (volume mongo_data) with a backup every 3 days in /var/backups/daybook/latest.gz (only the newest is kept)."
  return 0
}

case "${1:-deploy}" in
  deploy) deploy ;;
  status) compose ps; curl -fsS "https://$API_DOMAIN/ready" && echo ;;
  logs) compose logs -f --tail 100 ;;
  stop) compose down ;;
  backup) backup ;;
  backup-if-due) backup_if_due ;;
  *) die "Unknown command: $1 (use deploy, status, logs, stop or backup)" ;;
esac
