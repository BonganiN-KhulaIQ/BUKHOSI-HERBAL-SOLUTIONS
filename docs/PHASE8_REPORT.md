# Phase 8: QA, security and performance (2 December 2026)

Independent reports (written by separate reviewers who did not build the code):
`plans/reviews/phase8-test-report.md` and `plans/reviews/phase8-security-review.md`.

## Gate: no critical failures open
Neither review found a Critical or High issue. Money handling (PayFast signature, amount, merchant, replay, forged notices), the compliance gate, admin/store authorisation (1,500+ route probes) and delivery-area rules all held.

## What the reviewers found and what was done

| ID | Finding | Status |
|---|---|---|
| SEC-01 | Storefront had no security headers | **Fixed** (CSP, frame, referrer, nosniff, permissions; HSTS in Caddy; X-Powered-By off) |
| SEC-02 | No rate limiting on logins | **Fixed**: 20 attempts per 15 minutes per address on all sign-in, sign-up and reset requests (HTTP 429 after that), verified live. Per-process memory, fine for one server; Cloudflare in front is still recommended. `DISABLE_AUTH_RATE_LIMIT=true` exists for automated tests only |
| SEC-03 | Leftover `/api/payment-return` set the cart cookie from a link | **Fixed** (route disabled, returns 404) |
| SEC-04 | Production guard allowed wildcards, http, reused secrets, sandbox in production | **Fixed**, verified by running the guard against bad configs |
| SEC-05 | Restricted product could be created as published | **Fixed**, verified (400) |
| SEC-06 | Order/cart readable by anyone holding the id (stock Medusa) | Accepted: ids are unguessable; referrer header now limits leakage |
| SEC-07 | Customer passwords of 1 character accepted | **Fixed**: minimum 10 characters on sign-up and reset (server and form), verified. Email enumeration on sign-up remains (stock Medusa, Low) |
| SEC-08 | Backend Docker build failed (dependency conflict) | **Fixed** (dependency aligned; image build now stops on any high/critical advisory). Image itself still not built here (no Docker) |
| SEC-09 | `.env.production` etc. not git-ignored | **Fixed** |
| X01 | Beauty & Body category page 404 | **Fixed** |
| X06 | Cart overflowed on phones | **Fixed** (table scrolls inside the page) |
| X11 | Raw React error when picking quantity 2 | **Fixed** (friendly "we don't have that many in stock"; dropdown limited to available stock) |
| X19/X20 | Phone `abc` and `123` accepted | **Fixed** (required, validated in browser and on the server) |
| X40/X41 | Login password and accordion buttons unlabelled | **Fixed** (verified) |
| X02, X31, X32, X39 | Dead Customer Service link, category title/canonical, store/contact titles, link contrast | **Fixed** |
| A2 | PayFast e2e script out of date | **Fixed**; now 23/23 |
| X27 | Not-found order page answers 200 | Open (Low) |
| X42, X43 | Cart popover nesting, heading order | Open (Low) |
| PERF | Store page ("All products") layout shift (0.69 desktop, 1.0 mobile) | **Fixed**: page now rendered on the server like the collection pages; shift is 0 on every page. The sidebar filters on that page are replaced by sort only (11 products); free-text search stays at /search |

## Performance (local production build, desktop and phone-size)
- Pages load in 0.2-0.4 s locally, largest paint 0.1-0.8 s, page weight 285-435 KB (276-298 KB of it script), 25-48 requests. Home, collection, product and cart: layout shift 0.
- Backend: product list 40 ms; 200 requests at 20 at a time finished in 2 s (median 191 ms, slowest 315 ms), on a development-mode server.
- Caveats: measured on this workspace (no network latency), not on the real server; no Lighthouse run. Re-measure after deployment.

## Test results after fixes
Unit 85/85. PayFast e2e 23/23. Browser checkout 10/10. Journey 52/52. Admin 11/11. Production guard: bad configs refused, good config accepted.

## Still unverified
Real PayFast sandbox (needs the owner's account), real email sending, the Docker images and compose stack, worker mode, restore rehearsal, real-phone testing, screen readers.

## Owner decision
"Nelspruit" currently gets Local delivery (treated as the old name of Mbombela). Keep or remove?
