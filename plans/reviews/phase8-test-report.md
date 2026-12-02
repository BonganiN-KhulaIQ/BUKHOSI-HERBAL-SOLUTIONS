# Phase 8 independent QA test report

Tester: independent QA (test-engineer role). Date: 2 December 2026. Branch: feat/qa-security (clean tree, no source changes, nothing committed).

## Scope

1. Existing automated tests: backend unit tests and the four e2e scripts in `apps/backend/scripts-e2e`.
2. New exploratory tests: mobile (375px) and desktop (1280px) browsing, product page, cart, checkout error paths, delivery-area rule, quantity limits, remove/persist, 404 and unknown country, product SEO, keyboard navigation and focus, button colour contrast, console errors, link and image crawl, admin pages.
3. Accessibility spot checks (axe-core 4.14.1 injected into every crawled page, plus manual keyboard and contrast checks).

Not tested: live PayFast (sandbox site never contacted; the e2e scripts fake the PayFast confirmation), the `pending_review` "orderable only in sandbox" switch in a non-sandbox configuration (covered only by existing unit tests), screen readers, real phones, cross-browser (Chrome only), email delivery, performance/load.

## Environment

- Backend http://localhost:9000 (Medusa dev), storefront http://localhost:8000 (`next start`), region `za`, ZAR. Chrome via Playwright 1.63 (python), Node scripts for API checks.
- 12 products: 11 published, 1 draft (skin-soap), all `compliance_status = pending_review`.
- Local data touched (test DB only): `top-up-stock.mjs` raised stock to reserved+3 for the e2e runs; before exploratory tests I set every inventory item back to reserved+1 (available quantity 1 each, matching the owner rule). The e2e scripts created test orders/carts; payfast e2e temporarily flips King Bloom Juice metadata (left at `pending_review`). Scratch scripts and screenshots are in `/tmp/qa`.

## Results

Severity scale: Critical (money/legal/security, blocks ordering), High (main flow broken for many users), Medium (visible defect or rule gap with workaround), Low (polish, minor a11y/SEO).

### Existing automated suites

| ID | Area | Test | Expected | Actual | Result | Severity | Evidence |
|----|------|------|----------|--------|--------|----------|----------|
| A1 | Backend | `npm run test:unit` | All pass | 7 suites, 80 tests passed | PASS | | `/tmp/qa/unit.log` |
| A2 | PayFast e2e | `payfast-sandbox-e2e.mjs` checkout, signature, amount, replay, idempotency, invalid/failed notices | 23 checks pass | 21 pass, 2 fail (A2a, A2b) | FAIL (test script) | Low | `/tmp/qa/payfast.log` |
| A2a | PayFast e2e | "restricted product cannot be added to cart" | 4xx on add | Script's setup call `POST /admin/products/:id {metadata.compliance_status: restricted}` on a published product is refused 400 by the publish guard ("Cannot publish restricted product(s)"), so the product never became restricted and the add returned 200 | FAIL (script is stale, product guard behaves as designed) | Low | repro `/tmp/qa/r.mjs`; guard also proven by admin e2e |
| A2b | PayFast e2e | "paid-but-restricted: no order created" | no order | same cause as A2a: product was not restricted, so an order was (correctly) created | FAIL (script is stale) | Low | `/tmp/qa/payfast.log`; the restricted-after-carting path is therefore NOT verified end to end by this script, only by unit tests (`compliance-gate.unit.spec.ts`) |
| A3 | Browser e2e | `browser_checkout_e2e.py` shopper to PayFast form, notification, confirmation | 10 checks | 10/10 | PASS | | `/tmp/qa/browser.log` |
| A4 | Journey e2e | `journey_e2e.py` pages, search, cart edit, account, mobile, console | 52 checks | 52/52 | PASS | | `/tmp/qa/journey.log` |
| A5 | Admin e2e | `admin_e2e.py` login, sales overview, selling-status widget, restricted-publish guard | 11 checks | 11/11 | PASS | | `/tmp/qa/admin.log` |

### Exploratory tests (new)

Viewport column: M = 375px, D = 1280px, both = run at both.

| ID | Area | Test | Expected | Actual | Result | Severity | Evidence |
|----|------|------|----------|--------|--------|----------|----------|
| X01 | Crawl | Crawl from `/za` (29 internal URLs, both viewports): every internal link returns 200 | all 200 | 27 return 200; `/za/categories/beauty-&-body` returns 404 | FAIL | Medium | Linked from footer/menu. Backend returns the category for `handle=beauty-%26-body` (`curl`), storefront page returns 404. `/tmp/qa/crawl.json` |
| X02 | Crawl | Link `/customer-service` (account layout, `account-layout.tsx:33`) | 200 | 404 (also lacks `/za` prefix) | FAIL | Low | `/tmp/qa/crawl.json` page `/za/account` |
| X03 | Crawl | Images on all pages load (naturalWidth>0), no img missing alt attribute | none broken | none broken, none without alt attribute (58 page loads) | PASS | | `/tmp/qa/crawl.json` |
| X04 | Console | Console errors/warnings on every crawled page | none | none other than the 404 responses of X01/X02 and aborted `_rsc` prefetches during navigation (benign) | PASS (with X01/X02) | | `/tmp/qa/crawl.json` |
| X05 | Mobile layout | No horizontal overflow at 375px on every crawled page | overflow 0 | 0 on all 29 pages (cart empty) | PASS | | `/tmp/qa/crawl.json` |
| X06 | Mobile layout | Cart page with one item at 375px | no horizontal scroll | page is 41px wider than viewport; table "Total" column pushed off screen | FAIL | Medium | `/tmp/qa/ov.py`; screenshot `/tmp/qa/m375_qty2.png` |
| X07 | Quantity | API: add quantity 2 of a 1-in-stock product | refused | 400 "Some variant does not have the required inventory" | PASS | | `/tmp/qa/api.mjs` |
| X08 | Quantity | API: add 1 then add 1 again; update line to 2 | second add and update refused | both 400, cart stays at 1 | PASS | | `/tmp/qa/api.mjs` |
| X09 | Quantity | API: quantity 0, -1, 1.5, 999999 | refused | all 400 | PASS | | `/tmp/qa/api.mjs` |
| X10 | Quantity | UI cart: choose quantity 2 (both) | stays 1, total stays R100 | stays 1, total ZAR 100.00 | PASS | | `/tmp/qa/flow.py` |
| X11 | Quantity | UI cart: customer sees a clear message when 2 is refused (both) | friendly "only 1 in stock" | storefront server action returns HTTP 500 and the page shows the raw text "Minified React error #441; visit https://react.dev/errors/441 ..."; quantity dropdown also offers 1 to 10 although stock is 1 | FAIL | Medium | `/tmp/qa/m375_qty2.png`, `/tmp/qa/ov.py` (POST /za/cart -> 500) |
| X12 | Quantity | Product page "Add to cart" again for item already in cart (both) | refused or disabled with message | button stays enabled, click does nothing, cart stays 1, no message | PASS (quantity safe) / UX gap | Low | `/tmp/qa/flow.py` Q3 |
| X13 | Cart | Remove item empties cart with empty message (both) | yes | yes | PASS | | `/tmp/qa/flow.py` |
| X14 | Cart | Remove one of two items (both) | one left | one left | PASS | | `/tmp/qa/flow.py` |
| X15 | Cart | Cart persists after reload and in a new tab (both) | 2 items | 2 items both times | PASS | | `/tmp/qa/flow.py` |
| X16 | Cart | Empty cart page and `/checkout` with empty cart (both) | empty message, no checkout form | as expected | PASS | | `/tmp/qa/flow.py` |
| X17 | Checkout | Submit address with all fields empty (both) | blocked, required fields flagged | 6 required fields flagged invalid, stays on address step | PASS | | `/tmp/qa/m375_checkout_empty.png` |
| X18 | Checkout | Invalid email `not-an-email` (both) | rejected | rejected by browser validation | PASS | | `/tmp/qa/flow.py` |
| X19 | Checkout | Invalid phone `abc` (both) | rejected | accepted, proceeds to delivery step | FAIL | Medium | `/tmp/qa/flow.py` K3 |
| X20 | Checkout | Short phone `123` (both) | rejected | accepted, proceeds to delivery step | FAIL | Medium | `/tmp/qa/flow.py` K3b |
| X21 | Delivery area | City Johannesburg 2000 (both) | only Collection offered | only Collection (R0) | PASS | | `/tmp/qa/m375_jhb.png` |
| X22 | Delivery area | Mbombela, MBOMBELA, "Mbombela " (trailing space), Matsulu (both) | Collection + Local delivery R15 | both options, R15 | PASS | | `/tmp/qa/flow.py` |
| X23 | Delivery area | Barberton; "Matsulu Township Johannesburg" (both) | Collection only | Collection only | PASS | | `/tmp/qa/flow.py` |
| X24 | Delivery area | City "Nelspruit" (both) | owner rule says Matsulu and Mbombela only | Local delivery offered; code comments state Nelspruit is accepted as the old name of Mbombela (`configure-commerce.ts:10`, `cart.ts:340`) | INFO (needs owner confirmation) | n/a | `/tmp/qa/flow.py` |
| X25 | Errors | Unknown country `/zz`, `/zz/store`, `/xx/products/hibiscus-tea` | 404 page | HTTP 404 "Page not found" | PASS | | `/tmp/qa/misc.py` |
| X26 | Errors | Unknown product, category, collection, `/za/no-such`, `/za/%00`, draft product `/za/products/skin-soap` | 404 | all HTTP 404 | PASS | | `/tmp/qa/misc.py` |
| X27 | Errors | `/za/order/nope/confirmed` | 404 status | page says "Page not found" but HTTP status is 200 (soft 404) | FAIL | Low | `/tmp/qa/misc.py` |
| X28 | Errors | Search `?q=<script>alert(1)</script>` | escaped | rendered as text in heading, no script executed | PASS | | `/tmp/qa/misc.py` |
| X29 | SEO | Product page title, meta description, canonical, Open Graph, JSON-LD Product | present and correct | all present; canonical `.../za/products/hibiscus-tea`; og:price present | PASS | | curl of `/za/products/hibiscus-tea` |
| X30 | SEO | Product image alt text | descriptive | product page images have alt (product name); cart line image alt is generic "Product image 1" | PASS / Low gap | Low | `/tmp/qa/explore1.py` output |
| X31 | SEO | Category page title and canonical | `Name | BUKHOSI` once; canonical = page URL | title is "Herbal Teas | BUKHOSI Herbal Solutions | BUKHOSI Herbal Solutions" (suffix twice); canonical is `http://localhost:8000/herbal-teas` (wrong path, no `/za/categories/`) | FAIL | Low | curl of `/za/categories/herbal-teas`; `categories/[...category]/page.tsx` |
| X32 | SEO | `/za/store` and `/za/contact` | brand in title, canonical | titles are just "Store" and "Contact"; no canonical tag | FAIL | Low | curl |
| X33 | SEO | robots.txt and sitemap.xml | present; cart/checkout/account blocked | present, those paths disallowed, sitemap 200 | PASS | | curl |
| X34 | Contact | Contact page shows WhatsApp 076 343 9060 and calls 082 909 1882, links work | correct | both shown; links `wa.me/27763439060`, `tel:+27829091882` | PASS | | `/tmp/qa/misc.py` |
| X35 | Keyboard | Tab through product page (30 stops), focus visible | visible focus on each stop | every visible stop has an outline or ring; Add to cart shows a thin blue ring | PASS | | `/tmp/qa/focus_add.png`, `/tmp/qa/misc.py` |
| X36 | Keyboard | Focus Add to cart and press Enter | item added | cart count 2, item present | PASS | | `/tmp/qa/misc.py` |
| X37 | Contrast | Primary buttons (Add to cart, Continue to delivery): computed colours | at least 4.5:1 | white on black, 21:1 | PASS | | `/tmp/qa/misc.py` |
| X38 | Contrast | "Go to checkout" button | at least 4.5:1 | script read the wrapper element (1:1, invalid); screenshot shows white text on black, same style as other buttons; ratio not measured on the real element | NOT MEASURED (visual only) | | `/tmp/qa/m375_qty2.png` |
| X39 | Contrast | axe color-contrast on all pages | none | home link "View all" (#3b82f6 on white) is 3.67:1, below 4.5:1; also on other pages with the same link/style | FAIL | Low | `/tmp/qa/misc.py` |
| X40 | A11y | Account/login form labels | all inputs labelled, buttons named | axe: password input has no label (rated critical by axe), email has title-only label, show-password button has no accessible name | FAIL | Medium | `/tmp/qa/misc.py` axe-account |
| X41 | A11y | Product page accordion buttons | named | axe button-name: 2 unnamed buttons (Product Information / Shipping & Returns accordions) on every product page | FAIL | Medium | `/tmp/qa/misc.py` axe-product |
| X42 | A11y | Header cart popover | no nested interactive controls | axe nested-interactive on every page (link inside button) | FAIL | Low | `/tmp/qa/misc.py` |
| X43 | A11y | Heading order | sequential | axe heading-order on store, account and product pages | FAIL | Low | `/tmp/qa/crawl.json` |
| X44 | A11y | `<html lang>`, one h1 per page | present | `lang="en"`, exactly one h1 on all 58 loads | PASS | | `/tmp/qa/crawl.json` |
| X45 | Admin | Products, Orders, Sales overview, Inventory, Customers, Settings load after login | load without errors | all load (HTTP 200); Orders logged one `ERR_TUNNEL_CONNECTION_FAILED` (an external resource blocked by this sandbox proxy, not identified, probably environmental) | PASS | | `/tmp/qa/misc.py` |
| X46 | Console | Console errors during shopping/checkout flow (both) | none | server 500 and React error #441 from X11, plus one external `ERR_TUNNEL_CONNECTION_FAILED` | FAIL (covered by X11) | | `/tmp/qa/flow.py` |

## Summary counts

- Existing suites: 5 runs; unit, browser, journey and admin fully green; PayFast e2e 21/23. Individual checks: 80 unit + 21 + 10 + 52 + 11 = 174 pass, 2 fail (both caused by a stale test script, A2a/A2b, not a product defect).
- Exploratory rows X01 to X46 (46 rows): 29 PASS (some with a note), 15 FAIL, 2 not a pass/fail (X24 needs an owner answer, X38 not measured).
- The 15 failures by severity: Critical 0, High 0, Medium 7 (X01, X06, X11, X19, X20, X40, X41), Low 7 (X02, X27, X31, X32, X39, X42, X43), plus X46 which just repeats X11 (console errors).

## Verdict

No critical or high failures are open. The rules the owner cares most about held up in every test I ran: quantity 2 and any over-stock quantity is refused by the backend, no courier options exist, Local delivery appears only for Matsulu and Mbombela (and Nelspruit, see X24), restricted products cannot be published (guard works), PayFast notification checks (signature, amount, server confirmation, replay) all passed, and admin pages load cleanly.

Medium issues to fix before launch: the Beauty & Body category page 404 (X01), horizontal overflow of the mobile cart (X06), the raw React error and HTTP 500 when a customer picks quantity 2 in the cart (X11, ideally also limit the dropdown to available stock), phone numbers not validated (X19, X20), and accessibility labels on the login form and product accordions (X40, X41).

Open question for the owner: is "Nelspruit" an accepted delivery town (X24)?

Caveat on coverage: the "product restricted after being added to cart" path is not proven end to end, because the e2e script that covers it is out of date (A2a, A2b); only unit tests cover it. The e2e script should set the status through the admin widget (which unpublishes the product) or through the unpublish path, then re-run.
