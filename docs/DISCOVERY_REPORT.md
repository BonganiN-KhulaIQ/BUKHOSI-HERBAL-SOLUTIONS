# BUKHOSI Herbal Solutions: Project Discovery Report

**Phase 1: Project Discovery and Setup Assessment**
**Date:** 2 December 2026
**Status:** For owner review. No implementation has started and nothing has been deployed.

---

## 0. Summary and recommendation

**Recommended approach:** build BUKHOSI's store from the **Medusa DTC Starter** (Medusa 2.23.1 backend + Next.js storefront). Medusa itself is installed from npm and not copied from Repository A. Adapt the **Claude Code Agent Scaffold** to this stack and strip out parts that don't apply (Red Hat policy text, Python/FastAPI defaults).

**What I verified (actually ran, not read about).** On an unmodified copy of the DTC Starter in a throwaway discovery folder:

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | Passed (about 25 s) |
| Backend `medusa build` (server + admin) | Passed |
| Storefront `tsc --noEmit` | Passed |
| `pnpm audit --prod` | **26 advisories: 2 critical, 8 high, 16 moderate** (details in section 9) |
| Run against a database / browser test | **Not done.** No PostgreSQL server is installed in this workspace (only the `psql` client and `redis-server`). |

**Five findings that change the plan:**

1. **The starter pins Next.js 16.3.8, which has 2 critical and 1 high advisory** (affected range 16.0.0 to 16.4.0, patched in 16.4.1). The first foundation task must be a version bump, then a re-audit.
2. **Medusa's RBAC, SSO (OIDC) and audit-log modules are Enterprise Edition, under a separate commercial licence.** The brief asks for role-based access control. We cannot use `@medusajs/rbac` without a commercial agreement with MedusaJS, Inc. This needs an owner decision (section 6.3).
3. **No ready-made PayFast or Peach Payments provider for Medusa v2 turned up** in my searches of the Medusa integrations directory, npm, and the web. Medusa documents a supported way to write a custom payment provider, so this is feasible, but it is real engineering work and must be tested in sandbox first. A Paystack plugin for Medusa v2 does exist (section 8).
4. **The starter ships demo data and defaults that must not reach production:** EUR currency, European regions (Denmark, etc.), demo products, and default store policies (30-day returns, a shipping rate of "10", 2–3 day transit). These would contradict our rules against inventing delivery prices or times. All must be replaced with ZAR / South Africa values the business confirms.
5. **The free tiers do not carry a live store on their own.** Vercel's free Hobby plan is restricted to non-commercial personal use, so the storefront needs a paid plan or another host once the business takes orders. Medusa needs a persistent host (at least 2 GB RAM per instance, plus Redis) that free tiers generally can't provide (section 12).

**Decisions I need from you are listed in section 17.** The short version: approve the architecture, decide how to handle the RBAC licensing gap, and say whether any product contains regulated ingredients.

---

## 1. Project overview

BUKHOSI Herbal Solutions needs a production-grade online store: catalogue, cart, checkout with a South African payment gateway, customer accounts, orders and inventory, an admin dashboard, WhatsApp/enquiry contact, and basic sales reporting. It must be mobile-first, secure, POPIA-aware, and compliant for herbal and wellness products (no invented health claims; regulated products blocked from sale until cleared).

Known business context, to be confirmed by you before it appears on the site: the business is based in Matsulu, South Africa, and customers currently order on WhatsApp (076 343 9060). A product catalogue (PDF/WhatsApp/social) is already being prepared, which should become our product-data source.

---

## 2. Repository assessment

Snapshot of each repository as of 2 December 2026 (shallow clones, read-only).

### Repository A: `medusajs/medusa` (commerce framework source)

| Item | Finding |
|---|---|
| Version | `@medusajs/medusa` **2.23.1**; latest commit 1 Dec 2026 (very actively maintained) |
| What it is | A Yarn-workspaces monorepo of the framework itself: commerce modules (product, cart, order, pricing, payment, inventory, customer, fulfilment, etc.) and providers |
| Licence | **MIT, except Enterprise Edition materials** (`packages/modules/rbac`, `packages/modules/providers/auth-oidc`, `packages/modules/audit`), which need a separate commercial agreement. The notice states that enabling an Enterprise feature flag is a representation that you hold such an agreement. |
| Payment providers in repo | Stripe, Adyen only. **No PayFast, Peach, Yoco, or Ozow.** |
| Other providers | Auth (email/password, Google, GitHub), file (local, S3), notification (SendGrid, local), Redis cache/lock, Postgres search and locking |
| Role in our project | **Reference and documentation only.** Applications consume it as npm packages. We should not fork, copy, or vendor this repo. |

### Repository B: `medusajs/dtc-starter` (backend + storefront)

| Item | Finding |
|---|---|
| Structure | pnpm + Turborepo monorepo: `apps/backend` (Medusa app) and `apps/storefront` (Next.js App Router) |
| Versions | Medusa 2.23.1, **Next.js 16.3.8**, React 19, Tailwind 3, TypeScript 6, Jest 29 (backend tests only; the storefront has no test suite) |
| Requirements | Node **≥ 22.23.4** (this workspace has 22.23.5), pnpm 10.11.1, PostgreSQL 15+ |
| Licence | MIT |
| Latest commit | 27 Nov 2026 (bumps Medusa to 2.23.1) |
| Built-in features | Product catalogue with variants, cart with promo codes, multi-step checkout, customer accounts/order history/addresses, search, sitemap/robots/OG images, shipping and returns policy pages |
| Payments shipped | Stripe, Adyen, PayPal constants, and a "system default" (manual) provider. Nothing South African. |
| AI-agent support | Ships `AGENTS.md` / `CLAUDE.md` pointing to it, and supports Medusa's docs MCP server and agent skills |
| Extras to review | Machine-facing endpoints `/ucp/*` (catalog, cart and checkout-session operations for AI agents), a `/buy/[items]` cart-link route, and `/llms.txt`. These expose cart and checkout creation to automated clients. **Recommend disabling them until reviewed.** |
| Gaps against our brief | No PayFast; no sales-reporting dashboard confirmed (to be checked when we run the admin); no testimonials, WhatsApp, FAQ or About pages; storefront default region is `dk`; seed data is EUR/Europe |

### Repository C: `camillanapoles/claude-code-agent-scaffold` (AI team template)

| Item | Finding |
|---|---|
| Contents | 17 agents, 16 rule files, 9 skills, 2 hooks, shared permissions in `.claude/settings.json` |
| Licence | Apache-2.0 (keep licence and notices for any files we copy) |
| Last commit | 9 March 2026 (about 9 months old; may lag current Claude Code behaviour) |
| Setup path | Copy into the project, then run the interactive `/setup` wizard, or follow `START_HERE.md` |
| Mismatches with our project | (a) **Red Hat-specific AI-compliance rule** (Red Hat policies, "Fedora Allowed Licenses", `*.redhat.com` hostnames) is imported into `CLAUDE.md` for every session and must be replaced with BUKHOSI-appropriate rules. (b) Python/FastAPI/SQLAlchemy defaults in `api-development.md`, `database-development.md`, `python-style.md`, `code-style.md`. (c) RFC 7807 error-format rule that conflicts with Medusa's own error conventions. (d) Its commit hook appends an `Assisted-by` trailer, so we will reconcile with the attribution trailers this environment already adds. (e) Minor: a typo'd allowed domain (`githubcontent.com`) in `settings.json`; README counts don't match the actual files. |
| Good fits | Plan-review-first governance, review gates, agent file/tool boundaries, `/review`, `/status`, `/adr`, a "sensitive data check" hook (opt-in; we should enable it), deny rules for `rm -rf`, force-push, hard reset, and reading `.env` |

---

## 3. Recommended architecture

```
                         Customers (mobile / desktop)
                                    │
                         ┌──────────▼───────────┐
                         │ Storefront (Next.js) │  apps/storefront
                         │  server-side calls   │  holds NO secrets
                         └──────────┬───────────┘
                                    │ Store API (publishable key)
                         ┌──────────▼───────────┐       ┌──────────────────┐
  Admin (staff) ───────► │  Medusa backend      │──────►│ Payment gateway  │
  /app (protected)       │  server mode + admin │◄──────│ (sandbox → live) │
                         │  + worker mode       │ webhook / ITN, verified   │
                         └───┬────────┬─────────┘       └──────────────────┘
                             │        │
                    ┌────────▼──┐  ┌──▼─────┐  ┌──────────────┐  ┌───────────┐
                    │PostgreSQL │  │ Redis  │  │ File storage │  │ Email     │
                    └───────────┘  └────────┘  │ (S3-style)   │  │ provider  │
                                               └──────────────┘  └───────────┘
```

**Key architectural decisions (proposed):**

1. **Start from the DTC Starter's structure** (`apps/backend`, `apps/storefront`) and add `docs/`, `.claude/`, `scripts/`, `.github/workflows/`. This matches your suggested layout, so we are not forcing Medusa into an incompatible shape.
2. **Medusa stays on npm, pinned to one version (2.23.1)** with an upgrade policy (patch updates reviewed weekly; minor updates via a branch with tests).
3. **Payment confirmation is server-side only.** An order is marked paid only after the gateway's signed server-to-server notification (webhook / ITN), validated by the backend. Medusa exposes payment webhooks at `/hooks/payment/{provider}`. A return to the storefront is never treated as proof of payment.
4. **Product compliance gate enforced in the backend, not just the UI.** Each product carries a compliance status (draft / restricted / approved). Products that are not approved are excluded from the public sales channel, and cart/checkout workflows reject them. Hiding a button is not enough. Design to be validated in Phase 5.
5. **Regions and currency:** one South Africa region in ZAR. Prices shown in full, including taxes, because ECTA requires full price disclosure (exact VAT handling to be confirmed with your accountant).
6. **Shipping:** configurable manual shipping options first (Medusa ships a manual fulfilment provider). No courier integration until arrangements and prices are confirmed.
7. **Admin:** use Medusa Admin for products, inventory, orders and customers, with small custom admin pages only for gaps (for example sales summary), per "don't rebuild what exists".
8. **Environments:** local → staging → production, each with its own database, secrets and sandbox/live payment credentials.

---

## 4. Technology stack

| Layer | Choice | Notes |
|---|---|---|
| Frontend | Next.js (App Router), React 19, TypeScript, Tailwind CSS 3 | Starter uses Tailwind 3; stay on it to avoid a risky migration. Next.js **must be bumped to ≥ 16.4.1** |
| Backend | Medusa 2.23.1 on Node 22 (≥ 22.23.4), TypeScript | Server and worker instances in production |
| Database | PostgreSQL 15+ | Managed in production, with backups |
| Cache/events/locks | Redis | Medusa's docs say Redis is required for production, with the Redis event bus, workflow engine, locking and caching modules recommended |
| File storage | S3-compatible bucket | Local file storage is not suitable for production |
| Email | Transactional email provider (SendGrid module exists) | Order confirmations; provider to be chosen |
| Payments | Custom provider for PayFast (preferred) or an existing plugin | Section 8 |
| Testing | Jest (backend, via `@medusajs/test-utils`); add Playwright (storefront end-to-end) | Starter has no storefront tests |
| CI/CD | GitHub Actions | Lint, typecheck, test, audit on every PR |
| Package manager | pnpm 10.11.1 | As pinned by the starter |

---

## 5. AI agent structure

**Design:** the main Claude Code session acts as the **CTO / lead orchestrator** (the scaffold's routing and workflow rules live in `CLAUDE.md`). Specialists are the scaffold's agents, reused where responsibilities match.

### 5.1 Mapping your 17 roles to the scaffold

| # | Your role | Scaffold agent | Action |
|---|---|---|---|
| 1 | CTO / Orchestrator | Main session (+ `workflow-patterns` skill) | Configure in `CLAUDE.md` |
| 2 | Product Manager | `product-manager` | Reuse, adapt to e-commerce |
| 3 | Software Architect | `architect` | Reuse |
| 4 | Requirements Analyst | `requirements-analyst` | Reuse |
| 5 | Technical Lead | `tech-lead` | Reuse |
| 6 | Frontend Developer | `frontend-developer` | Reuse, retarget to Next.js/Tailwind |
| 7 | Backend Developer | `backend-developer` | Reuse, retarget to Medusa workflows/modules |
| 8 | Database Engineer | `database-engineer` | Reuse; scope to custom Medusa modules/migrations |
| 9 | API Designer | `api-designer` | Reuse; scope to custom routes and webhooks |
| 10 | E-commerce Specialist | none | **New:** Medusa commerce config, payments, inventory, compliance gate |
| 11 | QA / Test Engineer | `test-engineer` | Reuse; add Playwright |
| 12 | Security Engineer | `security-engineer` | Reuse; add POPIA and payment checks |
| 13 | Code Reviewer | `code-reviewer` | Reuse |
| 14 | Performance Engineer | `performance-engineer` | Reuse |
| 15 | DevOps Engineer | `devops-engineer` | Reuse; GitHub Actions + chosen host |
| 16 | Technical Writer | `technical-writer` | Reuse |
| 17 | SEO Specialist | none | **New:** metadata, sitemap, structured data, accessibility |

**Not used (parked, not deleted):** `project-manager`, `sre-engineer`, `debug-specialist`. They are not in your list, and the brief asks us not to add agents just to increase the team size. The orchestrator handles planning, and `debug-specialist` can be re-enabled if needed. So: **14 reused, 2 new, 3 parked.**

A product-compliance checklist should be a **rule + skill**, not an extra agent. The E-commerce Specialist owns it and the Code Reviewer enforces it.

### 5.2 File ownership (one writer per file)

| Agent | May modify | Read-only elsewhere |
|---|---|---|
| frontend-developer | `apps/storefront/src/**` except SEO-owned files | yes |
| seo-specialist | `apps/storefront/src/app/{sitemap,robots}.ts`, metadata and JSON-LD utilities | yes |
| backend-developer | `apps/backend/src/{api,workflows,subscribers,jobs,lib}/**` | yes |
| database-engineer | `apps/backend/src/{modules,links,migration-scripts}/**` | yes |
| ecommerce-specialist | `apps/backend/medusa-config.ts`, payment/shipping/region config, compliance gate workflow (with backend-developer, sequentially) | yes |
| test-engineer | `**/__tests__/**`, `apps/backend/integration-tests/**`, `tests/**` | yes |
| devops-engineer | `.github/**`, `scripts/**`, deployment config | yes |
| technical-writer | `docs/**`, `README.md` | yes |
| architect, tech-lead, requirements-analyst, product-manager | `docs/**` planning files and `plans/**` | yes |
| security-engineer, code-reviewer, performance-engineer | Reports only (`docs/reviews/**`) | yes |

### 5.3 Collaboration and quality gates

- **One branch (or Git worktree) per milestone**, with no two agents editing the same files at the same time.
- **Gate sequence per milestone:** plan → CTO approves plan → implement → test-engineer verifies independently → code-reviewer + security-engineer review → CTO accepts → pull request.
- **Merging to `main` and any deployment require human approval.** Nothing deploys without your explicit sign-off.
- Every task report states: what, why, files affected, expected outcome, tests, and pass/fail (as your brief requires).
- Enable the scaffold's **sensitive-data-check** hook and keep its deny rules (`rm -rf`, force push, hard reset, reading `.env`).

---

## 6. Integration strategy

### 6.1 Step by step (Phase 2–3, after your approval)

1. Create a new **private** GitHub repository `BUKHOSI-HERBAL-SOLUTIONS`.
2. Copy the DTC Starter source in (MIT; keep its licence notice). Keep its structure.
3. Copy the scaffold's `.claude/` and `CLAUDE.md` in (Apache-2.0; keep its licence). Run `/setup` with answers prepared from this report. Maturity = **production**.
4. Adapt the scaffold: replace the Red Hat AI-compliance rule with project rules; remove Python rules; rewrite API/database/UI rules for Medusa + Next.js; add the two new agents; park three.
5. **Bump Next.js to ≥ 16.4.1**, re-run install, build, typecheck and audit, and record the result.
6. Replace seed data and defaults with ZAR / South Africa placeholders, clearly labelled. Remove all demo products.
7. Disable `/ucp/*`, `/buy`, and `/llms.txt` pending review.
8. Set up Postgres + Redis locally, run migrations, create the first admin, and verify an end-to-end local build and run.

### 6.2 What we will not do

- No copying of the Medusa core repo into ours.
- No upgrading or downgrading across Medusa minor versions without tests.
- No removing or bypassing Medusa licence checks.

### 6.3 The role-based access control issue

| Option | Pros | Cons |
|---|---|---|
| **A (recommended for launch):** one owner account plus a small number of trusted staff accounts using Medusa's standard admin users; document who has access | No licence cost; simple | Staff accounts are expected to have equal access without RBAC (to be confirmed when we run the admin) |
| B: Add a thin custom permission layer (for example, restrict sensitive admin routes by role via middleware) | Finer control, no EE licence | Custom security code needs careful review and tests |
| C: Obtain an Enterprise licence from MedusaJS, Inc. | Official RBAC, SSO, audit logs | Commercial agreement and cost; contact required |

I will not use or enable the Enterprise modules without a licence. I recommend **A at launch, B only if staff roles are needed**, with C reconsidered if the business grows. **Please decide.**

---

## 7. Development environment requirements

| Need | Status in my workspace |
|---|---|
| Node ≥ 22.23.4 | 22.23.5 installed |
| pnpm 10.11.1 | Available via corepack (used successfully) |
| Git | 2.43.0 |
| PostgreSQL ≥ 15 server | **Not installed**; only the client. We need a local install or a hosted dev database for any DB-backed testing |
| Redis | `redis-server` binary present |
| GitHub access | Your connected account lists your own repositories; the three source repos are public and cloned read-only. **A new BUKHOSI repository still has to be created under your account, with your approval.** |
| Claude Code + Medusa docs MCP | Optional but recommended (`claude mcp add --transport http medusa https://docs.medusajs.com/mcp`) |
| Playwright browsers | To be installed in Phase 3 for storefront tests |

---

## 8. Payments and delivery

### 8.1 South African payment options

| Option | Medusa support found | Fees (as published) | Notes |
|---|---|---|---|
| **PayFast** | **No provider found**; custom payment provider needed | Cards 3.2% + R2.00; Instant EFT 2.0% (min R2.00); no setup or monthly fees; refund R2.00; standard payout R8.70 per payout; immediate payout 0.8% (min R14); all ex VAT (payfast.io/fees) | Most familiar to SA shoppers; Instant EFT is a strong fit. Settlement time is stated by third parties at around 2 business days (not verified on PayFast's own page) |
| **Peach Payments** | **No provider found**; custom provider needed | Not verified; needs a quote. Third-party comparison pages show plan-based pricing | Established SA/African provider; Hosted Checkout exists. Peach's own integration docs need review |
| **Paystack** | **Medusa v2 plugins exist** (`medusa-payment-paystack` 2.1.1, updated July 2026, others) | A third-party comparison lists 2.9% + R1.00 (early 2026); not verified on Paystack's own page | Community plugin; quality and ZAR/SA merchant support to be verified before relying on it |
| Yoco | None found | Third-party listing shows a lower local card rate; not verified | Not evaluated further |

**Recommendation:** build a **PayFast custom payment provider** (sandbox first), verifying payments through PayFast's signed server notification. Use the Paystack plugin only as a fallback if PayFast integration proves impractical. To be confirmed in Phase 5: PayFast's current API documentation, signature validation, refund API, and merchant verification requirements.

**Medusa's documented route for a custom provider** is the Payment Module Provider interface. It needs unit and integration tests, plus replay and duplicate-webhook handling, since payment code is the highest-risk part of the build.

### 8.2 Delivery

Start with **configurable manual shipping options** (name, price, area, estimate) entered by you. No price or delivery-time promise is published until you confirm courier arrangements (for example, local couriers or collection points) and rates. Courier integration is a later phase.

---

## 9. Security considerations

**Findings so far**

| Item | Detail |
|---|---|
| Next.js 16.3.8 | 2 critical + 1 high advisories; patched in ≥ 16.4.1. **Fix first.** |
| Other high advisories | `brace-expansion`, `minimatch`, `follow-redirects` (in Medusa CLI/tooling dependency chains), `source-map-js` (via `@medusajs/ui-preset` → Tailwind). Mostly build/CLI-time paths; each needs triage, with a patch or override where one exists |
| Default secrets | `.env.template` uses `JWT_SECRET=supersecret` and `COOKIE_SECRET=supersecret`. Production must use long random values; startup should refuse the placeholders |
| Starter CORS | Template allows `https://docs.medusajs.com` in CORS lists, so remove it for production |
| Agent-facing endpoints | `/ucp/*`, `/buy`, `/llms.txt` expand the attack surface; disable by default |

**Controls we will build or verify**

- Secrets only in environment variables or the host's secret store; `.env.example` with no real values; secret scanning in CI and in the commit hook.
- Payment secrets stay on the backend only; card data never touches our servers (hosted or gateway-redirect payments only).
- Admin hardening: strong passwords and, if available, 2FA at the host or identity level; admin path protected; consider IP or network restrictions.
- Input validation (Medusa's zod validators on custom routes), rate limiting on login, register, contact form and checkout endpoints, CSRF/CORS correctness, safe error messages.
- Webhook signature verification and idempotent handling (duplicates and replays).
- Dependency audits in CI (fail on high/critical in production dependencies unless triaged and documented).
- POPIA: data minimisation, privacy notice at collection, consent for marketing, secure access to customer data, retention rules, and a breach-response plan.

---

## 10. Regulatory and compliance considerations

*This is a technical and project summary, not legal advice. Items below need review by a qualified South African lawyer or compliance consultant before launch.*

1. **Product classification.** In South Africa, products ordinarily consumed as food or drink fall under the Foodstuffs, Cosmetics and Disinfectants Act (labelling and advertising under regulation R146). Claims that a product treats, prevents or cures disease can push it into **medicines** regulation (SAHPRA). That is the reason the site must not carry therapeutic claims unless lawfully authorised. (Source: a food-regulatory consultancy's guidance, so confirm with your own adviser.) SAHPRA also regulates "complementary medicines". Your products' classification must be confirmed per product.
2. **Cannabis and hemp.** The Cannabis for Private Purposes Act, 2024 covers private use, possession and cultivation, and commercial sale remains prohibited. Press commentary in 2026 says the Act has not been operationalised and does not create a legal retail market. A Foodstuffs Act regulation notice with a title about prohibiting the sale, import and manufacture of foodstuffs containing cannabis/hemp also exists (I saw the title only, not its content or current status). **Any product with cannabis or hemp ingredients stays unpublished and un-purchasable.** The compliance gate in section 3 is designed for this, and you should confirm with your lawyer.
3. **Online selling law (ECTA, CPA).** ECTA section 43 requires the supplier's details (legal name, registration number, physical address, contact details), full price including taxes, delivery/payment/return terms, and complaints procedures to be on the website *before* the customer commits. Non-compliance can give customers a right to cancel. The Consumer Protection Act affects returns, refunds, advertising and terms. A joint NCC/CGSO paper on e-commerce consumer protection (March 2026) exists as background reading.
4. **POPIA.** Appoint an Information Officer and register them with the Information Regulator, publish a privacy policy, secure customer data, and review any cross-border hosting (storing data on servers outside South Africa carries conditions). Get consent before using testimonials or customer images.
5. **Premises and labels.** Food-premises approval and compliant product labels are likely relevant to the herbal drinks. I did not research these in depth, so please confirm with your adviser.
6. **Policies.** FAQ, Shipping, Returns, Privacy and Terms are drafted as **templates for legal review** and are not published until approved.

---

## 11. Branding and content

- Colours from the brief (#174D35, #C5A044, #F5F1E7, #252A26, #FFFFFF) are the starting palette. The design agent refines them once real logo and photo files are supplied.
- **No invented history, awards, certifications, testimonials, or product claims.** Missing items are clearly marked placeholders.
- The starter's styling is Medusa's generic UI preset. A BUKHOSI design system (tokens, typography, components) is built in Phase 4 so it doesn't look like a template store.

---

## 12. Estimated operating costs

**I cannot give one defensible total yet.** Prices below come from public pages and third-party articles, are in US dollars, exclude VAT, and haven't been converted to rand. Phase 9 produces a quoted estimate before launch.

| Item | Development phase | Live store | Source / status |
|---|---|---|---|
| GitHub (private repo) | Free tier assumed | same | Not re-checked |
| PostgreSQL | Local, or Neon Free (per project: 1 GB storage, 100 CU-hours/month; compute scales to zero after 5 min; hitting limits suspends compute until the next month) | Paid managed database: Neon Launch is pay-as-you-go, $0.106 per CU-hour compute and $0.35 per GB-month storage | neon.com FAQ and pricing (Nov 2026) |
| Medusa backend host | Local | Medusa's guide says at least **2 GB RAM per instance**, with **Redis** and separate server/worker instances. Third-party model for self-hosting on a PaaS: about **$35–106/month**. **Medusa Cloud**: Develop $29, **Launch $99**, Scale $299 per month, with no platform fee on sales | Medusa docs; Elogic (Oct 2026); BuildWithMatija (Apr 2026, modelled not quoted) |
| Storefront host | Develop locally. Hobby is for non-commercial use, and whether pre-launch development of a commercial store qualifies is unclear | **Vercel Hobby is restricted to non-commercial personal use**, so a live store needs Vercel Pro or another host. Price not verified | Vercel fair-use guidelines |
| File/image storage | Local | S3-compatible bucket (Cloudflare R2, Railway Bucket, etc.), cost not yet quoted | Not costed |
| Email (order confirmations) | Free tier of a provider | Not costed | Not costed |
| Domain (.co.za) and DNS | n/a | Not costed | Not costed |
| Monitoring / error tracking | Free tier | Not costed | Not costed |
| **PayFast fees** (per sale, ex VAT) | Sandbox is free | Cards 3.2% + R2.00; Instant EFT 2.0% (min R2.00); R2.00 per refund; payouts R8.70 each (standard). Example: a R500 card sale costs R18.00 | payfast.io/fees |
| Legal/compliance review | n/a | Likely a one-off professional cost | Not costed |

Free tiers are fine for building and testing. They are **not** a safe basis for a live shop: databases can suspend at quota limits, hosts may sleep, and the Vercel Hobby plan rules out commercial use. **No paid service will be bought without your approval.**

---

## 13. Development phases (proposed)

| Phase | Goal | Gate to move on |
|---|---|---|
| **1. Discovery** (this report) | Assess repos, architecture, risks | **Your approval** of this report |
| **2. AI team configuration** | Adapt scaffold, agents, rules, workflow | Agent matrix reviewed; dry-run of a small task |
| **3. Project foundation** | New repo, Next.js ≥ 16.4.1, Postgres/Redis, clean build, ZAR placeholders, demo data removed | Clean install/build/typecheck/audit recorded |
| **4. Brand + storefront** | Design system, homepage, shop, product pages, About, Contact, FAQ, policy templates, mobile polish | Your visual approval; accessibility and mobile checks |
| **5. Commerce backend** | Products, inventory, customers, carts, orders, checkout, compliance gate, PayFast provider (sandbox) | Backend and webhook tests pass; sandbox payments work |
| **6. Integration** | Storefront ↔ backend end to end | Full customer journey passes in staging |
| **7. Admin + reporting** | Admin permissions, publish controls, sales overview | Owner walkthrough |
| **8. QA + security + performance** | Independent test report, security review, performance budget | **No critical failures open** |
| **9. Deployment prep** | Hosting, backups, secrets, domain, monitoring, cost report | **Your explicit approval** (spending, go-live) |
| **10. Handover** | Docs, guides, known limitations, roadmap | Owner sign-off |

Each phase ends with a Completed / Outstanding / Issues / Testing / Next steps summary in plain language.

---

## 14. Initial risk register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Critical Next.js advisories in the starter | Certain (verified) | High | Bump to ≥ 16.4.1 first; re-audit |
| R2 | No PayFast/Peach provider exists; custom build is complex | High | High | Sandbox-first build, replay/idempotency tests, review by security-engineer, Paystack fallback |
| R3 | RBAC requires a commercial licence | Certain | Medium | Option A/B/C in section 6.3; owner decision |
| R4 | Regulated or non-compliant products published or sold | Medium | Very high | Backend compliance gate, owner approval of catalogue, legal review |
| R5 | Therapeutic claims creep into copy or SEO text | Medium | High | Rule + Code Reviewer checklist; claims only from approved product sheets |
| R6 | Missing business info delays launch (legal entity, logo, photos, ingredients) | High | Medium | Placeholders and a tracked checklist (section 16) |
| R7 | Free tiers fail under real traffic or are not allowed commercially | High | Medium | Cost plan in Phase 9; paid hosting decision with you |
| R8 | Scaffold is nine months old; rules may conflict with the current Claude Code | Medium | Low | Dry-run in Phase 2 before relying on it |
| R9 | Medusa upgrades introduce breaking changes | Medium | Medium | Pin versions; upgrade on a branch with tests |
| R10 | POPIA/ECTA/CPA non-compliance | Medium | High | Policy templates for legal review; Information Officer; ECTA s43 data on site |
| R11 | Default secrets / starter CORS left in production | Medium | High | Startup checks; checklist; secret scan in CI |
| R12 | Hosting outside South Africa (latency; POPIA cross-border) | Medium | Medium | Check regions in Phase 9; legal view on transfers |
| R13 | Single developer/agent bottleneck on payments | Medium | Medium | Strict reviews; small milestones |

**Dependencies:** your approvals; a PayFast merchant account (sandbox first, then live verification); product data and photos; logo and brand files; legal review; domain; hosting/payment accounts that **you** create or authorise.

---

## 15. Phase 1 scope notes: what I did *not* do

- I did not run the backend against a database, open the admin, or run the storefront in a browser (no PostgreSQL server here).
- I did not review Medusa's admin for a built-in sales-report feature. Treat a custom sales overview as likely, pending a check.
- I did not read PayFast's or Peach's API documentation in depth, or contact any provider.
- I did not verify Paystack's South African merchant availability or the quality of its Medusa plugins.
- Legal and regulatory points come from public sources and need professional confirmation.
- Cost figures are third-party or published list prices, not quotes.

---

## 16. Missing business information and credentials

**Business identity (needed for ECTA section 43 and the footer)**
- Registered legal name, trading name, registration number, VAT status/number
- Physical address, phone, email, WhatsApp number to display
- Information Officer name and contact (POPIA)

**Brand assets**
- Logo files (vector if possible), brand guidelines, social links
- Product photography and approved product images

**Products (every product, before it is publishable)**
- Name, size/variants, ingredients, usage directions, warnings, allergen information, shelf life
- Price (incl. VAT) and stock quantities
- Written confirmation of how each product is classified and whether it can lawfully be advertised, sold and delivered
- Whether **any** product contains cannabis, hemp or other regulated ingredients

**Operations**
- Delivery areas, courier or collection arrangements, shipping prices and delivery estimates (to enter in the shipping options)
- Return and refund approach (must respect the CPA)
- Business bank account and documents for the PayFast merchant application

**Content**
- Mission, vision, genuine business story
- Genuine customer testimonials with written permission to publish

**Accounts to be created or authorised by you** (nothing is created without approval)
- GitHub repository, payment gateway (sandbox then live), hosting, email provider, domain, analytics (if wanted)

---

## 17. Decisions requested

1. **Approve the architecture:** DTC Starter + Medusa 2.23.1 + adapted agent scaffold, in a new private GitHub repository named `BUKHOSI-HERBAL-SOLUTIONS`.
2. **RBAC:** choose Option A, B or C in section 6.3. I recommend A for launch.
3. **Payments:** approve building a PayFast custom provider in sandbox first (Paystack as fallback).
4. **Regulated ingredients:** tell me whether any product contains cannabis, hemp or other regulated ingredients. If so, those products stay unpublished and un-purchasable.
5. **Hosting budget:** approve evaluating (not buying) paid options. I'll bring quotes in Phase 9.
6. **Your first deliverables:** logo, product list with ingredients and prices, and your legal entity details. Placeholders are used until then.

Once you approve, I will start **Phase 2: AI team configuration**.

---

## Appendix A: Verification log (commands actually run)

| What | Where | Result |
|---|---|---|
| `git ls-remote` on `medusajs/medusa` | workspace | Reachable |
| Shallow clones of all three repos | `~/discovery/*` | Done, read-only |
| `pnpm install --frozen-lockfile` | DTC Starter copy | Exit 0 |
| `pnpm build` in `apps/backend` | DTC Starter copy | Backend and admin build completed |
| `tsc --noEmit` in `apps/storefront` | DTC Starter copy | Exit 0 |
| `pnpm audit --prod` | DTC Starter copy | 26 advisories (2 critical, 8 high, 16 moderate) |
| `npm search` for PayFast, Peach, Yoco, Ozow, Paystack Medusa plugins | npm registry | Only Paystack plugins found. The search tool returned a lot of unrelated results, so absence is "not found", not "does not exist" |

## Appendix B: Sources

- Medusa repository, licences, README, and DTC Starter README, `AGENTS.md`, package files (inspected locally)
- Agent scaffold README, `START_HERE.md`, `CLAUDE.md`, rules, settings, hooks (inspected locally)
- Medusa deployment guide: https://docs.medusajs.com/learn/deployment/general
- Medusa Cloud pricing summaries: https://elogic.co/?p=476308, https://www.buildwithmatija.com/blog/medusajs-pricing-cloud-self-host-costs-2026
- PayFast fees: https://payfast.io/fees
- Paystack Medusa plugin: https://npmjs.com/package/medusa-payment-paystack
- Medusa custom payment provider docs: https://docs.medusajs.com/resources/references/payment/provider
- Neon free-plan limits: https://neon.com/faqs/free-plan-limits-and-quotas, https://neon.com/blog/new-usage-based-pricing
- Vercel Hobby plan restrictions: https://vercel.com/docs/limits/fair-use-guidelines
- Cannabis for Private Purposes Act: https://www.gov.za/sites/default/files/gcis_document/202406/50744-03-06-cannabisforprivatepurposesact-72024.pdf, https://businesstech.co.za/news/business-opinion/864490/these-stores-are-illegal-in-south-africa-but-theres-one-in-almost-every-shopping-mall/, https://lp.euromonitor.com/article/south-africas-cannabis-market-building-momentum-despite-regulatory-inaction
- Foodstuffs Act, food vs medicine classification: https://ascfoodsafety.com/food-or-medicine-classification/, https://www.sahpra.org.za/?p=801
- Cannabis/hemp foodstuffs prohibition notice (title only): https://www.gov.za/documents/notices/foodstuffs-cosmetics-and-disinfectants-act-regulations-prohibition-sale
- ECTA / CPA / POPIA: https://mjkinc.co.za/compliance/ecommerce-ecta, https://thencc.org.za/wp-content/uploads/2026/03/Consumer-Protection-in-e-Commerce.pdf
