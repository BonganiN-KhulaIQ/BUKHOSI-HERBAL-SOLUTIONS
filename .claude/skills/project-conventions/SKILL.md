---
description: BUKHOSI technology stack, directory layout, commands and environment configuration. Reference for all agents.
user_invocable: false
---

# Project Conventions

## Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Language | TypeScript (strict) | 6.x (as pinned by starter) |
| Runtime | Node.js | >= 22.23.4 |
| Package manager | pnpm (Turborepo) | 10.11.1 |
| Backend | Medusa | 2.23.1 (pinned; upgrades on a branch with tests) |
| Frontend | Next.js App Router, React 19 | >= 16.4.1 (security patch required) |
| Styling | Tailwind CSS | 3.x (as in starter) |
| Database | PostgreSQL | 15+ |
| Cache / events / locks | Redis | required in production |
| Payments | PayFast custom provider (sandbox first) | n/a |
| Backend tests | Jest via `@medusajs/test-utils` | 29 |
| Storefront e2e tests | Playwright | to be added in Phase 3 |
| CI | GitHub Actions | n/a |

## Layout

See `.claude/rules/architecture.md`.

## Commands (run from repo root unless noted)

```bash
pnpm install --frozen-lockfile
pnpm run dev                      # backend (9000, admin at /app) and storefront (8000)
pnpm run build
pnpm run lint
pnpm audit --prod
cd apps/backend && pnpm run test:unit
cd apps/backend && pnpm run test:integration:modules
cd apps/backend && pnpm run test:integration:http
cd apps/backend && pnpm medusa db:migrate
cd apps/storefront && npx tsc --noEmit
```

Commands needing PostgreSQL or Redis require those services; report honestly if they were not available.

## Environment

- `.env` files are gitignored. `.env.example` lists every variable with no real values
- Backend secrets: `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `COOKIE_SECRET`, PayFast credentials. Storefront public variables: publishable key, backend URL, base URL, default region (`za`)
- Three environments (local, staging, production), separate secrets and databases

## Source of truth for Medusa behaviour

1. `AGENTS.md` inside the installed `@medusajs/*` package in `node_modules`
2. Official docs (https://docs.medusajs.com) and the Medusa docs MCP server
3. Never rely on memory of Medusa v1 patterns
