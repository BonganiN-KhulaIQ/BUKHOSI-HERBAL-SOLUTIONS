#!/usr/bin/env bash
# Free stakeholder demo inside a GitHub Codespace (no laptop storage, no card needed for the free allowance).
#   bash deploy/codespace-start.sh setup   (runs automatically when the Codespace is created, 10-15 minutes)
#   bash deploy/codespace-start.sh start   (run again after the Codespace has stopped and been reopened)
# Test payments only. NOT yet run in a real Codespace: expect small fixes on first use.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
[ -n "${CODESPACE_NAME:-}" ] || { echo "Run this inside a GitHub Codespace."; exit 1; }
DOMAIN=${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}
SHOP=https://${CODESPACE_NAME}-8000.${DOMAIN}
API=https://${CODESPACE_NAME}-9000.${DOMAIN}
ADMIN_EMAIL=demo-admin@bukhosi.test
STATE=$HOME/.bukhosi-demo; mkdir -p "$STATE"
[ -f "$STATE/admin-pw" ] || { openssl rand -base64 18 | tr -d '/+=' > "$STATE/admin-pw"; }
ADMIN_PW="$(cat "$STATE/admin-pw")Aa1"
[ -f "$STATE/jwt" ] || openssl rand -hex 32 > "$STATE/jwt"
[ -f "$STATE/cookie" ] || openssl rand -hex 32 > "$STATE/cookie"

services() {
  sudo service postgresql start >/dev/null; sudo service redis-server start >/dev/null
  for i in $(seq 1 20); do sudo -u postgres pg_isready -q && break; sleep 1; done
}

write_env() {
  cat > apps/backend/.env <<ENV
NODE_ENV=development
DATABASE_URL=postgres://postgres:postgres@localhost:5432/bukhosi
REDIS_URL=redis://localhost:6379
JWT_SECRET=$(cat "$STATE/jwt")
COOKIE_SECRET=$(cat "$STATE/cookie")
STORE_CORS=$SHOP
ADMIN_CORS=$API
AUTH_CORS=$API,$SHOP
STOREFRONT_URL=$SHOP
BACKEND_PUBLIC_URL=$API
PROTOTYPE_MODE=yes
PAYFAST_MODE=sandbox
PAYFAST_MERCHANT_ID=10000100
PAYFAST_MERCHANT_KEY=46f0cd694581a
PAYFAST_PASSPHRASE=
OWNER_NOTIFY_EMAIL=owner@local.test
ENV
}

start_backend() {
  curl -fs localhost:9000/health >/dev/null 2>&1 && return
  (cd apps/backend && nohup npx medusa develop > "$STATE/backend.log" 2>&1 &)
  for i in $(seq 1 90); do sleep 3; curl -fs localhost:9000/health >/dev/null 2>&1 && return; done
  echo "Backend did not start; see $STATE/backend.log"; exit 1
}

publishable_key() {
  ADMIN_EMAIL=$ADMIN_EMAIL ADMIN_PW=$ADMIN_PW node -e '
const B="http://localhost:9000", j=(r)=>r.json();
(async()=>{
  const t=(await fetch(B+"/auth/user/emailpass",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PW})}).then(j)).token;
  const h={authorization:"Bearer "+t,"content-type":"application/json"};
  let k=(await fetch(B+"/admin/api-keys?type=publishable",{headers:h}).then(j)).api_keys?.[0];
  if(!k){
    k=(await fetch(B+"/admin/api-keys",{method:"POST",headers:h,body:JSON.stringify({title:"Storefront",type:"publishable"})}).then(j)).api_key;
    const sc=(await fetch(B+"/admin/sales-channels",{headers:h}).then(j)).sales_channels;
    await fetch(B+"/admin/api-keys/"+k.id+"/sales-channels",{method:"POST",headers:h,body:JSON.stringify({add:sc.map(x=>x.id)})});
  }
  console.log(k.token);
})().catch(e=>{console.error(e);process.exit(1)});'
}

start_storefront() {
  curl -fs localhost:8000/za >/dev/null 2>&1 && return
  export NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=$(publishable_key) NEXT_PUBLIC_MEDUSA_BACKEND_URL=$API \
         NEXT_PUBLIC_BASE_URL=$SHOP NEXT_PUBLIC_DEFAULT_REGION=za NEXT_PUBLIC_PROTOTYPE=yes
  cd apps/storefront
  [ -d .next ] || npx next build
  (nohup npx next start -p 8000 > "$STATE/storefront.log" 2>&1 &)
  for i in $(seq 1 30); do sleep 2; curl -fs localhost:8000/za >/dev/null 2>&1 && break; done
}

banner() {
  gh codespace ports visibility 8000:public 9000:public -c "$CODESPACE_NAME" >/dev/null 2>&1 \
    || echo "NOTE: open the PORTS tab and set ports 8000 and 9000 to Public (right-click, Port Visibility)."
  echo; echo "Shop:  $SHOP"; echo "Admin: $API/app   login: $ADMIN_EMAIL  password: $ADMIN_PW"
}

case "${1:-start}" in
  setup)
    sudo apt-get update -qq && sudo apt-get install -y -qq postgresql redis-server >/dev/null
    services
    sudo -u postgres psql -qc "alter user postgres password 'postgres'" && sudo -u postgres createdb bukhosi 2>/dev/null || true
    corepack enable; pnpm install --frozen-lockfile
    write_env
    (cd apps/backend && npx medusa db:migrate && npx medusa db:migrate:search || true)
    (cd apps/backend && npx medusa user -e "$ADMIN_EMAIL" -p "$ADMIN_PW")
    (cd apps/backend && npx medusa exec ./src/scripts/seed-catalog.ts && npx medusa exec ./src/scripts/configure-commerce.ts)
    (cd apps/backend && OWNER_STOCK_PER_PRODUCT=1 npx medusa exec ./src/scripts/set-stock.ts)
    start_backend; start_storefront; banner ;;
  start)
    services; write_env; start_backend; start_storefront; banner ;;
esac
