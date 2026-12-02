# Architecture Decision Records

## ADR-001: Base the project on the Medusa DTC Starter with Medusa 2.23.1 from npm
Status: Accepted by owner, 2 December 2026. Context: starter provides backend + storefront; Medusa core repo is framework source. Decision: new repo from the starter, Medusa consumed from npm, version pinned, upgrades on branches with tests. Consequences: starter demo data and defaults must be replaced.

## ADR-002: Adapt the Claude Code Agent Scaffold
Status: Accepted. Reused 14 agents, added `ecommerce-specialist` and `seo-specialist`, parked 3, removed Red Hat policy rule and Python rules, rewrote stack rules for Medusa/Next.js, replaced the commit-trailer hook with the environment's attribution lines. Apache-2.0 notice kept in `third_party/agent-scaffold/`.

## ADR-003: PayFast custom payment provider, sandbox first
Status: Accepted by owner, 2 December 2026. No ready-made PayFast or Peach provider was found for Medusa v2. Build a custom provider; verify payment only through the gateway's server-to-server notification. Live credentials need separate owner approval. Fallback: Paystack community plugin.

## ADR-004: RBAC Option A - no Enterprise modules
Status: Accepted by owner (recommended option), 2 December 2026. `@medusajs/rbac`, `@medusajs/audit`, `@medusajs/auth-oidc` require a commercial agreement and are not used. Launch with a small number of named admin accounts; revisit a custom permission layer (Option B) or a commercial licence (Option C) if staff roles are needed. To confirm when the admin is first run: what access standard admin users have.

## ADR-005: Disable agent-facing endpoints until reviewed
Status: Accepted (part of the approved architecture). `/ucp/*`, `/buy/*`, `/llms.txt` expose cart and checkout creation to automated clients. Disabled in Phase 3; re-enable only through an ADR and security review.

## ADR-006: Base store seeded for South Africa only
Status: Accepted (Phase 3). Seed creates the BUKHOSI sales channel, ZAR store, "South Africa" region (ZA), ZA tax region, one placeholder stock location and fulfilment zone. It creates no products, prices, shipping options or policy values. The starter's EUR/European demo seed, demo-product script and invented policy defaults were removed. Production boot is blocked by `medusa-config.ts` when secrets are placeholders, Redis is unset, or CORS contains localhost or docs.medusajs.com.

## ADR-007: Logo used as supplied; neutral product wording
Status: Accepted by owner, 2 December 2026. The owner chose to use the logo as is, including the cannabis leaf, after being told that cannabis-leaf imagery can draw attention from regulators, payment providers and advertising rules. Risk accepted by owner; the payment-gateway application should disclose the branding. The 14-product catalog contains no cannabis or hemp products. Website copy stays neutral (name, size, use) with no health-benefit claims, no "organic" and no "100% KHANYI" until the owner supplies evidence and legal sign-off.

## ADR-008: PayFast provider, compliance gate and delivery model
Status: Implemented in Phase 5 (sandbox only). Pending independent security and test review before merge.
- Payment is confirmed only by PayFast's server-to-server notification (ITN): signature, merchant id, our own payment id and amount, and a server confirmation call must all pass. The browser return page never marks an order paid; it only polls for the order the ITN created.
- A client cannot inject "verified" data into a payment session: verification is stored with an HMAC proof (`PAYFAST_RECORD_SECRET`, falls back to `JWT_SECRET`) that only the backend can produce.
- `merchant_key` appears in the checkout form because PayFast's redirect flow requires it. The passphrase never leaves the backend.
- Refunds are manual in the PayFast dashboard (provider refuses automated refunds).
- Compliance gate: `metadata.compliance_status` is approved, pending_review or restricted. It fails closed and is enforced when adding to cart, updating a line and completing a cart. `pending_review` products are orderable only when `PAYFAST_MODE=sandbox`. The catalog stays `pending_review` until the owner supplies ingredients and approves.
- Delivery: no courier shipping. A free "Collection" option exists. Local delivery in Matsulu and Mbombela is not created until the owner gives a fee and times.
- Live mode requires `PAYFAST_LIVE_APPROVED=yes` and a passphrase (checked at boot).

Review outcome (2 December 2026): independent security and test reviews were run on Phase 5. Fixed: a verified payment no longer survives a cart-total change; one notification per payment is processed at a time (locking module; production needs the Redis lock provider, Phase 9); a paid order with a product restricted after carting is logged for manual refund and not retried; PAYFAST_MODE must be exactly sandbox or live; the validate-URL override is localhost-only and refused in production; validate call has a 5 s timeout; a dedicated PAYFAST_RECORD_SECRET is required in production; the compliance gate fails closed on missing product data. Tests added afterwards: route-level unit tests (status ordering, duplicates, concurrent notifications with a serialising lock, retry after failure, paid-but-restricted, no secrets in logs), gate hook tests, amount edge cases, and an API end-to-end for restricted-after-carting. Amounts now must be plain decimals with at most two places. Deferred: PayFast source-IP allowlist, rate limiting, running the e2e scripts in CI, and a real multi-process race test (needs the Redis lock provider).

## ADR-009: Local delivery R15 in Matsulu and Mbombela, plus free collection
Status: Owner decision, 2 December 2026 ("no shipping; areas Matsulu and Mbombela; customers can collect; delivery fee R15"). No courier shipping. "Local delivery" is a flat R15 option offered only when the delivery address city is Matsulu, Mbombela or Nelspruit (province za-mp); "Collection" is free everywhere. Medusa matches cities exactly, so the storefront tidies the city text and sets the province for these towns when saving the address. Delivery and collection times are not published; the shipping page says the team confirms them after ordering. Re-run `configure-commerce` to create the options.

## ADR-010: Order emails through SendGrid (built into Medusa); owner-stated stock of 1
Status: Owner decisions, 2 December 2026.
- Email: owner chose a transactional email service. Medusa ships a SendGrid notification provider, so no custom sending code is used. Each paid order sends a confirmation to the customer and a "new paid order" note to the owner (`OWNER_NOTIFY_EMAIL`). Email failure is logged and never blocks an order. Without `SENDGRID_API_KEY` and `EMAIL_FROM` (development) emails are only logged; production refuses to start without them. Needed from the owner: a SendGrid account, an API key, and a verified sender address (ideally on the shop's own domain).
- Stock: the catalog has no quantities. Owner said to treat each published product as 1 in stock for now (script `set-stock.ts`, constant `OWNER_STOCK_PER_PRODUCT`; re-running never overwrites quantities edited in the admin unless `STOCK_RESET=1`). Verified: quantity 2 is refused and quantity 1 accepted when 1 is in stock. Replace with real quantities in the admin.

## ADR-011: Admin controls and sales overview (Phase 7)
Status: Implemented. Sales overview is a custom admin page backed by `GET /admin/sales-summary` (admin-authenticated; counts orders whose payment collection is completed and that are not cancelled; ranges limited to 400 days). Product "Selling status" widget edits `metadata.compliance_status`; choosing Restricted also sets the product to draft. A product that is restricted cannot be published (the update is rolled back). RBAC Option A confirmed in practice: all admin users have full access (see docs/ADMIN_GUIDE.md). The admin login page still says "Welcome to Medusa"; renaming it is cosmetic and deferred.

## ADR-012: Production deployment shape (Phase 9)
Status: Proposed, awaiting owner approval (no spend yet). One Johannesburg VPS (2 vCPU / 4 GB) running Docker Compose: Postgres, Redis, Medusa server, Medusa worker, Next.js storefront, Caddy for HTTPS. In production the backend uses Redis for event bus, cache and locking (the PayFast ITN lock relies on it across processes). The Redis workflow-engine module was tried and removed: it failed to boot (`sharedContainer`) in Medusa 2.23.1 and we use no long-running workflows. Backups are nightly dump plus uploads with a required off-server copy. Alternative: Railway managed. Email: SendGrid is only a 60-day trial, so Resend free tier (needs a small custom provider) or paid SendGrid is an owner decision. See docs/DEPLOYMENT.md and docs/COST_REPORT.md.

## ADR-013: Phase 8 hardening
Status: Implemented. Storefront security headers and CSP (form posts allowed only to PayFast); the starter's `/api/payment-return` route disabled; stricter production guard (https-only CORS, no wildcards, distinct secrets, explicit PayFast mode, sandbox in production only with `ALLOW_SANDBOX_IN_PRODUCTION=yes`); product create path guarded like update; cart server action returns errors instead of throwing; phone number now required. Login rate limiting is deliberately left to the edge (Cloudflare or Caddy plugin) and is a go-live item.

## ADR-014: Free prototype hosting (owner decision, 2 December 2026)
Status: Accepted. Until funding and final decisions, the shop is shown to stakeholders from a free host with PayFast sandbox (free). `PROTOTYPE_MODE=yes` lets the backend start without an email provider (emails are logged), requires `PAYFAST_MODE=sandbox`, and the storefront shows a prototype banner (`NEXT_PUBLIC_PROTOTYPE=yes`). Recommended free host: Oracle Always Free Ampere VM (now 2 cores / 12 GB) with Docker Compose and free sslip.io HTTPS hostnames; Render, Vercel and Google free tiers were rejected (512 MB / expiring database / non-commercial licence / 1 GB). Not for real customers. See docs/PROTOTYPE_HOSTING.md.
