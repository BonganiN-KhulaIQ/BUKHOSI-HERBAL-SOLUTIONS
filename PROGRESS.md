
## Phase 9 - deployment preparation (feat/deployment-prep)
Done: deployment plan, cost report, runbook, Dockerfiles (backend, storefront), docker-compose with Caddy, backup and restore scripts, production env example, Redis modules for production. Verified: production build, production boot with Redis, refusal on bad config. Not verified: Docker images and compose (no Docker engine here), worker mode, restore rehearsal. Phase 8 (QA, security, performance) is still outstanding and gates go-live. Awaiting owner approval of hosting and spend.

## Phase 8 - QA, security, performance (feat/qa-security)
Done: independent QA and security reviews (plans/reviews), fixes for all Medium findings except login rate limiting, password length and the store-page layout shift; summary in docs/PHASE8_REPORT.md. No critical or high issue open. Tests: unit 80/80, PayFast e2e 23/23, browser 10/10, journey 52/52, admin 11/11.

Phase 8 follow-up: login rate limiting, password minimum, and All-products layout shift fixed; 85 unit tests, all e2e suites green.
