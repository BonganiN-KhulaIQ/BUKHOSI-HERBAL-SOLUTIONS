# BUKHOSI Herbal Solutions: handover (Phase 10)

Status at handover: **a working, tested prototype. Not live.** No paid service is bought and no real payment can be taken. Stakeholder demo hosting is free (docs/PROTOTYPE_HOSTING.md).

## 1. What exists
- **Shop for customers** (Next.js): browse 11 published products in 5 groups, cart, checkout, PayFast payment, order confirmation, customer accounts, contact/shipping/returns/terms/privacy pages (terms and privacy are drafts needing legal review), search, mobile-first layout.
- **Admin for you** (Medusa): products, stock, orders, customers, a Sales overview page, and a "Selling status" control that decides whether a product can be sold (Approved, Pending review, Restricted).
- **Rules built in:** ordering only through the website with PayFast; no courier delivery; free Collection, or Local delivery at R15 for Matsulu and Mbombela (Nelspruit is also accepted: please confirm); each product has 1 in stock until you enter real quantities; products not yet "Approved" can only be bought while PayFast is in test mode.
- **Safety nets:** payment confirmations are verified four ways before an order is created; the server refuses to start in production with weak or placeholder settings; login attempts are limited; weak passwords are refused.

## 2. Where to read what
| You want to | Read |
|---|---|
| Run the shop day to day | docs/ADMIN_GUIDE.md |
| Show the prototype free | docs/PROTOTYPE_HOSTING.md |
| Go live and what it costs | docs/DEPLOYMENT.md, docs/COST_REPORT.md |
| Fix something that broke | docs/RUNBOOK.md |
| Install for development | docs/INSTALL.md |
| See why choices were made | docs/DECISIONS.md (ADR-001 to ADR-014) |
| See what testing found | docs/PHASE8_REPORT.md and plans/reviews/ |
| Product data and open questions | docs/BUSINESS_INPUTS.md |
| Phase history | docs/PROGRESS.md |

## 3. Accounts and who owns them
| Account | Needed for | Owner | Status |
|---|---|---|---|
| PayFast sandbox (free) | test payments | you | using PayFast's shared public test account; open your own at sandbox.payfast.co.za |
| PayFast live merchant | real payments | you (business) | not opened; needs ID, address, bank proof |
| Hosting | running the site | you | free Oracle VM for the prototype; paid server on approval |
| Domain (.co.za) | the shop's address | you | not bought |
| Email service | order emails | you | not chosen (Resend free tier recommended, SendGrid is paid after a 60-day trial) |
| GitHub repository | the code | you | BonganiN-KhulaIQ/BUKHOSI-HERBAL-SOLUTIONS |
Keep every password and key in a password manager, never in the repository or in chat.

## 4. What is still needed from you before real customers
1. **Legal review**, including the cannabis-leaf imagery in the logo (sale of cannabis products is not lawful in South Africa; branding that suggests it may draw regulators), the wellness claims, "organic" wording (certificates needed) and the unexplained "100% KHANYI" label. See docs/BUSINESS_INPUTS.md. Not legal advice.
2. Return policy text and company registration number (placeholders exist).
3. Names, descriptions and photos for the two unnamed products and the soap; ingredients and sizes; real stock numbers; VAT status.
4. Own live PayFast account; email service decision; hosting and domain decision and funding.
5. Move each product from "Pending review" to "Approved" once its ingredients and wording are checked.
6. Decision: keep "Nelspruit" as an accepted delivery town?

## 5. Known limits (honest list)
- Refunds are manual in the PayFast dashboard.
- The Docker images, compose stack, backup/restore scripts and the prototype setup script were never run on a real server (no Docker in the build workspace); the real PayFast sandbox and real email sending were never exercised either. Plan first-run fixes.
- Everyone with an admin login can do everything (decision ADR-004). Create admin accounts sparingly.
- Order and cart links work for anyone holding the link (standard Medusa); treat order links as private.
- Small known polish items: not-found order page answers 200, cart popover nests a control, heading levels skip, admin login says "Welcome to Medusa", inherited starter lint errors.
- Performance numbers were measured locally, not on a real server.

## 6. Looking after it
- Weekly: check orders, stock, uptime alerts. Monthly: server updates, confirm an off-server backup exists, test a restore quarterly.
- Changes: a developer works on a branch, runs `pnpm --filter backend test:unit` and the e2e scripts in `apps/backend/scripts-e2e`, and merges via pull request; CI runs audit, type checks, unit tests, build and a secret scan.
- The project includes an AI development team set-up (CLAUDE.md, .claude/agents) used to build this; a new developer, or Claude Code, should start with CLAUDE.md and docs/DECISIONS.md.
