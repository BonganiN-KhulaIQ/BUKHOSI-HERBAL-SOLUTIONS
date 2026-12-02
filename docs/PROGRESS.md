# Project Progress

Last updated: 2 December 2026

| Phase | Status |
|-------|--------|
| 1 Discovery | Complete; approved by owner (architecture, RBAC Option A, PayFast sandbox) |
| 2 AI team configuration | Complete in the local repository; awaiting owner review (see below) |
| 3 Project foundation | Complete and merged to `main` (PR #1) |
| 4 Brand and storefront | In progress on `feat/storefront-brand`; first pass complete, awaiting owner review |

## Open items for owner

- Regulated ingredients: owner confirmed on 2 December 2026 that some products contain cannabis or hemp, and that **none of them are in the 14-product catalog**. The owner holds a certificate from the Hemp council for the hemp products only. Those products are not loaded into the shop; if added later they start as `restricted` (unpublished, not orderable) until legal clearance exists. Catalog products stay `draft` until the owner approves them.
- Business information checklist: `docs/DISCOVERY_REPORT.md` section 16

## Phase 3 known issues (tracked)

- Storefront lint reports 10 errors inherited from the starter (unused args and `any` in `lib/data/cart.ts`, `@ts-ignore` and set-state-in-effect in layout components). CI lint step is `continue-on-error` until fixed in Phase 4.
- Backend has no unit tests yet (CI passes with `--passWithNoTests`); tests arrive with the payment provider and compliance gate in Phase 5.
- Storefront still shows starter branding and placeholder policy pages (Phase 4).
- Shipping options, shipping prices, return policy values and products are intentionally absent until the owner supplies them.
- Admin user access level (RBAC Option A) still to be confirmed in the admin UI.

## Owner decisions, 2 December 2026
- Product wording on the site: neutral (name, ingredient, size, how to use). No health benefit claims until legal sign-off.
- Contact numbers: both 076 343 9060 (WhatsApp orders) and 082 909 1882 (calls).
- Launch ordering: website checkout with PayFast, sandbox first.
- Catalog and logo recorded in `docs/BUSINESS_INPUTS.md`.
- Legal name: as on the logo, "BUKHOSI Herbal Solutions". Registration number and VAT status not yet supplied.
- Ingredients lists: not available yet (needed before publishing any product).
- "Organic": no certificate exists for the catalog products (only a Hemp council certificate for hemp), so the word is NOT used on the site.
- "100% KHANYI" label: owner said to ignore; not shown on the site.
- Names for the two unnamed products and the soap: not yet supplied (owner's reply was cut off at item 6).

## Phase 4 first pass (feat/storefront-brand)
- Catalog loaded from the owner's PDF: 11 products live in the local shop, Skin Soap held as draft, the two unnamed products not created. Neutral wording; no stock set (dev-only stock flag exists).
- Logo used as supplied by the owner (decision recorded in ADR-007). Brand colours taken from the logo.
- Medusa branding, GitHub links and onboarding banners removed; footer shows owner-supplied contact details and the owner's SAHPRA notice.
- Terms, privacy, shipping and returns pages are drafts pending legal review; shipping and returns show "not published yet" until the owner gives values.
- Search index switched to ZAR (run `db:migrate:search`).
- Still needed from owner: soap name/description/photo, two unnamed products, ingredients, sizes/weights, stock, delivery prices and areas, return policy, legal entity details.

## Phase 5 - commerce backend (feat/commerce-backend)
- PayFast payment provider, ITN webhook (`/hooks/payfast`), status endpoint, compliance gate hooks, collection shipping option (`configure-commerce` script), storefront PayFast button with return, cancel and pending pages.
- Verified: backend typecheck clean; 17 unit tests; 20/20 API end-to-end checks (`apps/backend/scripts-e2e/payfast-sandbox-e2e.mjs`); 10/10 browser checks (`browser_checkout_e2e.py`: collection offered, PayFast form to the sandbox host, signed notification, return to order confirmation).
- Not verified: the real PayFast sandbox (needs the owner's sandbox account); the empty-value signature rule is unconfirmed until then.
- Needed from owner: local delivery fee and times for Matsulu and Mbombela, PayFast sandbox merchant id, key and passphrase, approval of products.
- Known: Redis modules (event bus, cache, locking) are Phase 9; refunds manual.

## Phase 6 - integration (feat/integration-journey)
- Customer journey test `apps/backend/scripts-e2e/journey_e2e.py` (desktop 1280 and mobile 390): 12 pages including the 404 page, no horizontal overflow on mobile, product listing, search, cart quantity change and removal, account registration, order history, logout, console errors. 52/52 passed. Regression: API e2e 23/23, browser checkout 10/10, unit tests 66.
- Defect fixed: the cart "remove" control was an unlabelled icon with no test hook; it is now labelled "Remove".
- Not done / needs owner: order confirmation emails (no email provider configured), real stock numbers (products are stock-managed, so with zero stock they show as unavailable), the owner's PayFast sandbox account.
- Dev note: after a storefront rebuild, delete `apps/storefront/.next` first; stale cached pages caused chunk errors in testing.

## Phase 7 - admin and reporting (feat/admin-reporting)
- Sales overview page and API, product "Selling status" widget, restricted-cannot-be-published guard, owner admin guide. Tests: 79 unit tests; admin browser e2e `scripts-e2e/admin_e2e.py` 11/11 (login, sales page, widget, publish guard, unauthenticated access refused).
- Not verified: admin on a phone-size screen; walkthrough with the owner is the phase gate.
