# Project Progress

Last updated: 2 December 2026

| Phase | Status |
|-------|--------|
| 1 Discovery | Complete; approved by owner (architecture, RBAC Option A, PayFast sandbox) |
| 2 AI team configuration | Complete in the local repository; awaiting owner review (see below) |
| 3 Project foundation | Complete on branch `feat/foundation`; awaiting owner review |

## Open items for owner

- Regulated ingredients: owner confirmed on 2 December 2026 that **some products contain cannabis or hemp**. Products not yet identified, so every product stays `restricted` (unpublished, not orderable) until the owner names which ones are affected and legal clearance exists.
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
