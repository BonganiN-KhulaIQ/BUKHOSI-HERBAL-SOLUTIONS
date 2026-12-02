---
paths:
  - "apps/**/*"
---

# Project Architecture

Source of truth: the Medusa DTC Starter layout, pinned to Medusa 2.23.1. Read the `AGENTS.md` shipped inside each `@medusajs/*` package in `node_modules` before using it; it describes the installed version.

```
BUKHOSI-HERBAL-SOLUTIONS/
├── apps/
│   ├── backend/      # Medusa application (api routes, workflows, modules, links, admin extensions)
│   └── storefront/   # Next.js App Router storefront (server-side calls to Medusa; no secrets)
├── docs/             # requirements, architecture, ADRs, security, testing strategy, progress
├── plans/            # work plans and review outputs (agents write here)
├── scripts/          # operational scripts
├── .github/workflows # CI
└── .claude/          # agents, rules, skills, hooks
```

## Rules

- Package manager: pnpm (as pinned by the root `package.json`). Never introduce a second lockfile
- Backend extension points: `src/api` (routes + `middlewares.ts`), `src/workflows` (business logic), `src/modules` (custom data models and services), `src/links` (cross-module links), `src/subscribers`, `src/jobs`, `src/admin`
- Business logic goes in workflows and module services, never in route handlers
- Prefer Medusa's built-in commerce modules and core-flows over custom code; build custom only for gaps (PayFast provider, compliance gate, sales overview)
- The storefront talks to the backend only through `@medusajs/js-sdk` in `src/lib/data`
- Medusa Enterprise modules (`@medusajs/rbac`, `@medusajs/audit`, `@medusajs/auth-oidc`) must NOT be installed or enabled without a signed commercial agreement. See `docs/DECISIONS.md` (ADR-004)
- Environments: local, staging, production. Separate databases, secrets, and payment credentials for each

## Environment configuration

- `.env` files are gitignored; `.env.example` (committed) lists every required variable with no real values
- Production refuses to start with placeholder secrets (`supersecret`, empty values)
