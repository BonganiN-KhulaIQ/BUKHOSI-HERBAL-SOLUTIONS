# Project Progress

Last updated: 2 December 2026

| Phase | Status |
|-------|--------|
| 1 Discovery | Complete; approved by owner (architecture, RBAC Option A, PayFast sandbox) |
| 2 AI team configuration | Complete in the local repository; awaiting owner review (see below) |
| 3 Project foundation | Complete on branch `feat/foundation`; awaiting owner review |

## Open items for owner

- Regulated ingredients: answer to "does any product contain cannabis, hemp, or other regulated ingredients?" recorded as "yes" but unclear whether it means "yes, some do" or a general "yes". Until clarified, all such products are treated as `restricted`. Which products?
- Business information checklist: `docs/DISCOVERY_REPORT.md` section 16

## Phase 3 known issues (tracked)

- Storefront lint reports 10 errors inherited from the starter (unused args and `any` in `lib/data/cart.ts`, `@ts-ignore` and set-state-in-effect in layout components). CI lint step is `continue-on-error` until fixed in Phase 4.
- Backend has no unit tests yet (CI passes with `--passWithNoTests`); tests arrive with the payment provider and compliance gate in Phase 5.
- Storefront still shows starter branding and placeholder policy pages (Phase 4).
- Shipping options, shipping prices, return policy values and products are intentionally absent until the owner supplies them.
- Admin user access level (RBAC Option A) still to be confirmed in the admin UI.
