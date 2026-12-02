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
