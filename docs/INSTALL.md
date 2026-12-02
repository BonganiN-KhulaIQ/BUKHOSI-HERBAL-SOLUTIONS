# Local installation

Requirements: Node >= 22.23.4, pnpm 10.11.1, PostgreSQL 15+, Redis.

1. `pnpm install`
2. `cp apps/backend/.env.template apps/backend/.env` and `cp apps/storefront/.env.template apps/storefront/.env.local`. Generate `JWT_SECRET` and `COOKIE_SECRET` with `openssl rand -hex 32`. Set `DATABASE_URL`.
3. Create the database, then in `apps/backend`: `pnpm exec medusa db:migrate` (also runs the base-store seed), then `pnpm exec medusa db:migrate:search` (search indexes, ZAR prices).
4. Load the owner's catalog: `pnpm exec medusa exec ./src/scripts/seed-catalog.ts` (safe to re-run; no stock is set. For local testing only: `SEED_DEV_STOCK=50`, refused in production).
5. `pnpm exec medusa user -e you@example.com -p <password>` to create an admin.
6. `pnpm backend:dev`, open http://localhost:9000/app, copy the publishable API key (Settings) into `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`.
7. `pnpm storefront:dev` (http://localhost:8000). `NEXT_PUBLIC_*` values are fixed at build time, so rebuild after changing them.

Never commit `.env` files. Production deployment needs owner approval.

## PayFast (sandbox) setup
1. Copy the PayFast block from `apps/backend/.env.template` into `apps/backend/.env`. Use your own sandbox merchant id, key and passphrase from sandbox.payfast.co.za. Set `STOREFRONT_URL` and `BACKEND_PUBLIC_URL` (the notify URL must be publicly reachable for real sandbox tests).
2. Run `pnpm --filter backend exec medusa exec ./src/scripts/configure-commerce.ts` once to attach PayFast to the South Africa region and create the free Collection option.
3. Tests: `pnpm --filter backend test:unit`; end-to-end with `node apps/backend/scripts-e2e/payfast-sandbox-e2e.mjs` (see header for env vars).
