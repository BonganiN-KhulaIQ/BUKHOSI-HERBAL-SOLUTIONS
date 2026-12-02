---
paths:
  - "apps/backend/src/api/**/*"
  - "apps/backend/src/workflows/**/*"
  - "apps/backend/src/subscribers/**/*"
  - "apps/backend/src/jobs/**/*"
---

# Backend Development (Medusa 2.23.1)

- Routes live at `src/api/{store,admin,hooks}/<path>/route.ts` (file-based). Register middleware, auth and body/query validation in `src/api/middlewares.ts`
- Validate bodies and queries with zod via Medusa's validation middleware. Reject unknown input
- Authenticate every `/admin/**` custom route; customer-scoped `/store/**` routes must check the authenticated customer owns the resource
- Keep handlers thin: validate, call a workflow, return. Business logic belongs in workflows and module services
- Workflows: every step that changes state needs a compensation (rollback) function when it can be undone
- Re-use `@medusajs/medusa/core-flows` before writing new flows
- Webhook handlers (payments): verify the signature, be idempotent (replays and duplicates are normal), never trust redirect parameters. See `payments.md`
- Subscribers and jobs run in the worker instance; keep them idempotent and short
- Before using any `@medusajs/*` API, read that package's `AGENTS.md` in `node_modules`. Do not code Medusa v1 patterns from memory
