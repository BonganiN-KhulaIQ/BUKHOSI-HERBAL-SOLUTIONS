#!/usr/bin/env bash
# One-time setup of a fresh prototype server, run after `docker compose up -d --build postgres redis backend`.
# Usage: ./setup-prototype.sh admin@example.com 'a-long-admin-password'
# Not yet run on a real server (no Docker in the build workspace); expect to fix small things on first use.
set -euo pipefail
cd "$(dirname "$0")"
EMAIL=${1:?admin email}; PASS=${2:?admin password (10+ characters)}
run() { docker compose exec -T backend "$@"; }
run npx medusa db:migrate:search || true
run npx medusa user -e "$EMAIL" -p "$PASS"
run npx medusa exec ./src/scripts/seed-catalog.js
run npx medusa exec ./src/scripts/configure-commerce.js
docker compose exec -T -e OWNER_STOCK_PER_PRODUCT=1 backend npx medusa exec ./src/scripts/set-stock.js
echo "Done. Sign in at https://\$API_DOMAIN/app, copy the publishable key (Settings > Publishable API keys)"
echo "into NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY in deploy/.env, then: docker compose up -d --build"
