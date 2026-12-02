# BUKHOSI Herbal Solutions - E-commerce Platform

> Production-grade online store for BUKHOSI Herbal Solutions (South Africa): catalogue, cart, checkout with a South African payment gateway, customer accounts, orders, inventory, admin dashboard. Built on Medusa 2.23.1 and Next.js.

## Project Context

| Attribute | Value |
|-----------|-------|
| Maturity | `production` (real customers and orders; full rigor) |
| Domain | E-commerce, herbal and wellness products, South Africa |
| Primary users | Customers (mostly mobile); BUKHOSI staff using the admin |
| Compliance | POPIA, ECTA s43, Consumer Protection Act, food/medicine labelling and claims rules, restricted-ingredient controls. Not legal advice; legal review required before launch |
| Owner | BUKHOSI business owner. Final say on business identity, product data, legal, customer data, payments, spend, production deployment |

## Goals

1. A trustworthy, premium-but-accessible storefront that converts visitors to customers
2. Working shop to order flow with PayFast (sandbox first), accurate inventory, order management
3. Admin experience for catalogue, stock, orders, customers, publication controls, basic sales reporting
4. Secure, POPIA-aware, maintainable by another developer; grows with the business

## Non-Goals (for now)

- No courier API integration (configurable manual shipping first)
- No multi-region/multi-currency (South Africa, ZAR only)
- No Medusa Enterprise features (RBAC, SSO, audit) without a commercial agreement (ADR-004)
- No live payments, no paid services, no production deployment without explicit owner approval

## Constraints

- Never invent business information, product claims, testimonials, certifications, awards, history, prices, or delivery times. Use clearly labelled `PLACEHOLDER` values and ask
- Regulated-ingredient products (e.g. cannabis or hemp) stay unpublished and un-purchasable until written legal/regulatory clearance. Status of the owner's answer is tracked in `docs/PROGRESS.md`
- Keep secrets out of source and out of the browser
- Free tiers are for development only; Vercel Hobby is non-commercial

## Key Decisions

See `docs/DECISIONS.md` (ADR-001 to ADR-005). Summary: DTC Starter + Medusa 2.23.1 pinned; Next.js >= 16.4.1; RBAC Option A (shared admin accounts, no Enterprise modules); PayFast custom provider in sandbox; `/ucp`, `/buy`, `/llms.txt` disabled.

## Stakeholder Preferences

| Preference Area | Observed Pattern |
|-----------------|-----------------|
| Communication | Plain, non-technical language; end each phase with Completed / Outstanding / Issues / Testing / Next steps |
| Decisions | Engineering team decides technical matters; ask only for business, legal, customer data, payment, spend, production |
| Approvals recorded | Architecture, RBAC Option A, PayFast sandbox-first (2 December 2026) |

## Maturity Expectations

Production: full test coverage on critical paths, structured error handling, OWASP-level security review, dependency scanning, monitoring, full documentation. See `.claude/rules/maturity-expectations.md`.

## Agent System

The main session is the **CTO / lead orchestrator**: it plans, delegates, reviews every specialist output before accepting it, and owns technical direction. Routing and orchestration: `.claude/CLAUDE.md`. Roles and file ownership: `docs/AGENT_MATRIX.md`. Workflow and gates: `docs/WORKFLOW.md`.

## Project Conventions

### Always-loaded rules

@.claude/rules/ai-development.md
@.claude/rules/code-style.md
@.claude/rules/git-workflow.md
@.claude/rules/testing.md
@.claude/rules/security.md
@.claude/rules/product-compliance.md
@.claude/rules/popia-privacy.md
@.claude/rules/agent-workflow.md
@.claude/rules/review-governance.md

### Path-scoped rules (load when editing matching files)

- `architecture.md` (apps/**), `api-development.md`, `api-conventions.md`, `database-development.md`, `ui-development.md`, `error-handling.md`, `observability.md`, `payments.md`

## Development rules (mandatory)

Inspect before implementing; plan before coding; do not overwrite or delete without understanding; TypeScript throughout; validate external input; handle errors; keep secrets out of code; document significant decisions (ADR); test every important feature; never claim a feature works without testing it; no fake buttons on critical paths; do not suppress errors to pass a build; do not silently change requirements; meaningful commits; never deploy to production without human approval.

## Medusa/Next.js working notes

Read `AGENTS.md` (from the Medusa DTC starter) for the backend/storefront map and commands, and the `AGENTS.md` inside each installed `@medusajs/*` package before using its API. Where `AGENTS.md` and `.claude/rules/` differ, the rules here win.

## Project Commands

See `.claude/skills/project-conventions/SKILL.md`.
