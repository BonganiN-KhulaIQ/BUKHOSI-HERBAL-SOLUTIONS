# Phase 8 independent security review

Repo: `/home/claude/BUKHOSI-HERBAL-SOLUTIONS`, branch `feat/qa-security` (HEAD 2006ae3 at review time). Date: 2 Dec 2026.
Reviewer role: `.claude/agents/security-engineer.md` (read-only). No source file was modified and no git state was changed.

## Verdict

**No Critical or High finding is open.** Everything below is Medium or lower.

Three Medium items should be fixed before real customers are served:

- SEC-01: the storefront sends no security headers.
- SEC-02: the login endpoints are not rate limited.
- SEC-03: the leftover `/api/payment-return` route lets anyone set a visitor's cart cookie.

SEC-08 is not a vulnerability but it blocks the production backend image build, so the deploy path as written does not work yet.

The PayFast money path held up against every forgery I could run locally. It is described under "Checked and found OK". The one thing I could not test is PayFast's own server confirmation, because outbound traffic to `payfast.co.za` is blocked from this sandbox.

## Scope

- `apps/backend`: PayFast module, ITN webhook, compliance gate, publish guard, custom routes, `medusa-config.ts`, subscribers and email templates.
- `apps/storefront`: PayFast return/cancel routes, `/api/payment-return`, middleware, cookies, server actions, `dangerouslySetInnerHTML` use, security headers.
- `deploy/` (Caddyfile, compose, backup scripts), both Dockerfiles, `.dockerignore`, `.gitignore`, CI workflow.
- Git history (25 commits, all refs) and the working tree.
- Dependencies (`pnpm audit`).
- Live stack: backend :9000 and storefront :8000. The backend was running `medusa develop` (NODE_ENV=development) and the storefront `next start` (production build).

## Method

- Read all PayFast, compliance and config code.
- Enumerated routes from the compiled Medusa API directory: 257 `/admin` route files and 48 `/store` route files.
- Probed every admin route with GET, POST and DELETE:
  - unauthenticated;
  - with a customer JWT (a customer I registered for this review).
- Probed every store route:
  - without a publishable key;
  - with a key;
  - with a key plus a customer JWT.
- Forged ITN requests against a real payment session using my own MD5 signer.
- Checked CORS, response headers, cookie flags and error bodies with curl.
- Executed `medusa-config.ts` under `NODE_ENV=production` with crafted environments in an empty working directory, so the local `.env` did not interfere.
- Ran `pnpm audit --prod` and `pnpm audit`. Sanity-checked the audit tool against a known-vulnerable package. Audited the dependency tree that the Docker image would resolve.
- Searched the tree and every commit for secrets, including the actual local secret values: `JWT_SECRET`, `COOKIE_SECRET`, merchant key, publishable key and admin password.
- Created temporary test data, and removed what could be removed (see "Test artifacts").

## Findings

| ID | Severity | Location | Status |
|---|---|---|---|
| SEC-01 | Medium | Storefront and Caddy headers | Verified |
| SEC-02 | Medium | Auth endpoints, Caddyfile | Verified |
| SEC-03 | Medium | `apps/storefront/src/app/api/payment-return/route.ts` | Verified |
| SEC-04 | Low | `apps/backend/medusa-config.ts`, `src/lib/payfast-config.ts` | Verified by execution |
| SEC-05 | Low | `src/workflows/hooks/publish-guard.ts` | Verified |
| SEC-06 | Low | Medusa `/store/orders/:id`, `/store/carts/:id`, `/store/payfast/status` | Verified |
| SEC-07 | Low | Customer auth | Verified |
| SEC-08 | Low (deploy blocker) | `apps/backend/Dockerfile` | Verified (build step reproduced) |
| SEC-09 | Low | `.gitignore`, CI secret scan | Verified |
| SEC-10 | Info | PayFast ITN design notes | Verified by code and live probes unless stated |
| SEC-11 | Info | Exposure and surface notes | Verified |

### SEC-01 (Medium): no security headers on the storefront or the Caddy edge

- **Location:** `apps/storefront/next.config.js` `headers()` sets only `Link` and `Vary`. `deploy/Caddyfile` adds nothing.
- **Evidence:** `curl -sI localhost:8000/za` returned no CSP, `X-Frame-Options`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy`. It does return `X-Powered-By: Next.js`.
  - The backend does send `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` and `Content-Security-Policy: frame-ancestors 'self'`.
  - It sends no HSTS.
  - Caddy does not add HSTS by default.
- **Impact:**
  - The checkout and account pages can be framed by any site (clickjacking).
  - There is no CSP backstop against XSS.
  - There is no HSTS.
  - Referrer leakage is left to browser defaults. The order-confirmed URL contains the order id, which is a bearer capability (see SEC-06).
- **Reproduction:** `curl -sI http://localhost:8000/za | grep -iE 'content-security|x-frame|strict-transport|x-content-type|referrer|permissions'` prints nothing.
- **Fix:**
  - Add a `headers()` block in `next.config.js` for all routes: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy`, and a CSP.
  - The CSP needs `form-action 'self' https://www.payfast.co.za https://sandbox.payfast.co.za`, because checkout POSTs a form to PayFast.
  - Set `poweredByHeader: false`.
  - Add `header Strict-Transport-Security "max-age=31536000"` to both Caddy site blocks.

### SEC-02 (Medium): no rate limiting or lockout on authentication

- **Location:** Medusa `/auth/user/emailpass`, `/auth/customer/emailpass`, register and reset-password. There is no throttling in the app or in `deploy/Caddyfile`. `/app` (the admin UI) is served on the public API domain.
- **Evidence:** 40 consecutive wrong-password admin logins all returned 401 with no 429 and no delay. 60 rapid `/store/payfast/status` calls all returned 200.
- **Impact:** Online password guessing against the owner's admin account, and credential stuffing against customers. The admin password was not weak in my testing, but the control is absent.
- **Reproduction:** `for i in $(seq 1 40); do curl -s -o /dev/null -w "%{http_code} " -X POST localhost:9000/auth/user/emailpass -H 'content-type: application/json' -d '{"email":"admin@local.test","password":"x'$i'"}'; done`
- **Fix:**
  - Stock `caddy:2` has no rate-limit module. Either build Caddy with the `caddy-ratelimit` plugin, or put Cloudflare or fail2ban in front.
  - Limit `/auth/*` and `/hooks/*`.
  - Restrict `/app` and `/admin` on `API_DOMAIN` to the owner's IP or a VPN.
  - Use a long unique admin password.

### SEC-03 (Medium): `/api/payment-return` sets the visitor's cart cookie from an attacker-supplied query value

- **Location:** `apps/storefront/src/app/api/payment-return/route.ts`, lines 28-31. This is leftover Stripe/Adyen starter code. PayFast does not use it. The storefront bundle still ships the Adyen and Stripe client code.
- **Evidence:** An unauthenticated GET returned `set-cookie: _medusa_cart_id=cart_ATTACKER; HttpOnly; Secure; SameSite=lax; Max-Age=604800`.
- **Impact (cart fixation):**
  - An attacker creates a cart and sends the victim a link.
  - The victim's browser adopts the attacker's cart.
  - The victim then enters their email, phone and address at checkout.
  - Medusa carts are readable by anyone holding the cart id plus the public publishable key. I confirmed `GET /store/carts/<id>` works without any customer auth and returns the `shipping_address`.
  - So the attacker reads the victim's PII.
  - The `/store/payfast/status` route also maps a cart id to its order id (SEC-06).
  - The victim could also end up paying for a cart the attacker controls.
- **Reproduction:** `curl -si 'http://localhost:8000/api/payment-return?cart_id=cart_ATTACKER&redirectResult=x&country_code=za' | grep -iE '^(location|set-cookie)'`
- **Fix:** Delete the route. PayFast does not use it, and `payfast/return` and `payfast/cancel` cover the flow. Also remove the unused Stripe and Adyen components. If the route is kept, only call `setCartId` after the session has been verified server-side.

### SEC-04 (Low): production config guard has gaps

I ran `medusa-config.ts` with `NODE_ENV=production`. The guard correctly refused to start for each of these:

- an empty environment;
- placeholder or short secrets;
- localhost CORS;
- a missing Redis URL or SendGrid key;
- live mode without `PAYFAST_LIVE_APPROVED=yes`;
- live mode without a passphrase;
- `PAYFAST_SANDBOX_VALIDATE_URL` set.

The guard **started successfully** (no refusal) with each of the following:

| Config | Why it matters |
|---|---|
| `STORE_CORS='*'` or `AUTH_CORS='.*'` | Origin allow-list silently becomes open. |
| `http://` origins, `STOREFRONT_URL=http://x`, `BACKEND_PUBLIC_URL=http://y` | PayFast return and notify URLs, and the CORS origins, may be plain HTTP. |
| `PAYFAST_RECORD_SECRET` equal to `JWT_SECRET` | The error message says "not the JWT secret" but only length is checked. |
| `JWT_SECRET` equal to `COOKIE_SECRET`, or 32 repeated `a` characters | No distinctness or entropy check. |
| `PAYFAST_MODE=sandbox` in production | `pending_review` products become orderable, and no passphrase is required. Whether the real PayFast sandbox rejects a forged ITN was not testable (unverified). |
| Live mode with shared sandbox merchant `10000100` and a trivial record secret | Misconfiguration passes. |

- **Also:** `payfastConfig()` defaults `PAYFAST_MODE` to `"sandbox"` when it is unset, while `gateMode()` treats unset as `"none"`. A production box with merchant credentials and no mode would run a sandbox provider with no error.
- **Reproduction:** `cd /tmp/emptycwd && env -i NODE_ENV=production JWT_SECRET=<64hex> COOKIE_SECRET=<64hex> STORE_CORS='*' ADMIN_CORS=http://x AUTH_CORS='.*' DATABASE_URL=x REDIS_URL=x SENDGRID_API_KEY=a EMAIL_FROM=a@b.c OWNER_NOTIFY_EMAIL=a@b.c PAYFAST_MERCHANT_ID=10000100 PAYFAST_MERCHANT_KEY=k PAYFAST_MODE=sandbox PAYFAST_RECORD_SECRET=<same as JWT_SECRET> node guard-runner.cjs`, where the runner loads `medusa-config.ts` with `jiti`. It printed "guard passed".
- **Fix:**
  - Require `https://` origins.
  - Reject `*`, `.*` and empty entries in the three CORS variables.
  - Assert `PAYFAST_RECORD_SECRET !== JWT_SECRET` and `JWT_SECRET !== COOKIE_SECRET`.
  - Require `PAYFAST_MODE` to be explicitly set when `PAYFAST_MERCHANT_ID` is set.
  - Reject `PAYFAST_MODE=sandbox` in production unless an explicit override variable is set.
  - Reject merchant id `10000100` in live mode.
  - Make `payfastConfig()` throw when the mode is unset.

### SEC-05 (Low): publish guard covers only `updateProductsWorkflow`

- **Location:** `apps/backend/src/workflows/hooks/publish-guard.ts`.
- **Evidence:** `POST /admin/products` with `status: published` and `metadata.compliance_status: restricted` succeeded (201).
  - The product was then listed publicly by `/store/products`.
  - The cart gate did block adding it to a cart: `Not available to order`.
  - The update path (`POST /admin/products/:id`) and the batch path (`POST /admin/products/batch`) are both guarded. I tested both.
  - `compliance_status` is also returned in public store product metadata (Info).
- **Impact:** An admin can publish a restricted product without error, so it is visible but not purchasable. The risk is regulatory visibility of a restricted item, not a sale.
- **Reproduction:** with an admin token, `POST /admin/products` using `{"title":"x","status":"published","metadata":{"compliance_status":"restricted"},"options":[{"title":"Size","values":["S"]}],"variants":[{"title":"S","options":{"Size":"S"},"prices":[{"currency_code":"zar","amount":5}]}]}`.
- **Fix:** Also register `createProductsWorkflow.hooks.productsCreated` with the same check.
- **Related, unverified:**
  - The e2e script `apps/backend/scripts-e2e/payfast-sandbox-e2e.mjs` (lines 99, 116) sets `restricted` on a published product with a metadata-only update.
  - The publish guard now rejects that call; I got `Cannot publish restricted product(s)` for the same call shape.
  - The script's compliance assertions may be stale. I did not run it.
  - The admin widget handles this correctly by sending `status: draft` together with the metadata change.

### SEC-06 (Low): order and cart data are readable by anyone holding the id

- **Evidence:**
  - `GET /store/orders/order_01M8VJTPJK6QBACQK5DMEEJ01P` with only the publishable key returned the buyer's email, phone and full address.
  - The same holds for `GET /store/carts/<id>`.
  - `/store/payfast/status?cart_id=` returns the `order_id` for any cart id.
  - The storefront `/za/order/<id>/confirmed` page renders for anyone with the id.
- **Impact:** This is stock Medusa behaviour. The ids are ULIDs with about 80 random bits, so they are not guessable. They leak through browser history, shared links, and SEC-03.
- **Fix:**
  - Treat ids as secrets and set `Referrer-Policy` (SEC-01).
  - Optionally require the cart cookie, or a signed token, on the confirmed page.
  - Remove the `/payfast/return` dependency on `/store/payfast/status` returning the order id to unauthenticated callers, or bind it to the caller's cart cookie.

### SEC-07 (Low): customer password policy and email enumeration

- **Evidence:**
  - `POST /auth/customer/emailpass/register` with `password: "a"` returned a token.
  - Registering an existing email returns `Identity with email already exists`.
  - Registering `admin@local.test` through the customer provider returned the same message, so admin emails can be enumerated.
  - Reset-password returned 201 for both a known and an unknown email, which is fine.
- **Fix:** Enforce a minimum password length (10 or more) in the storefront and in a backend validation, or in a middleware on `/auth/*/register`.

### SEC-08 (Low, deploy blocker): backend image installs without a lockfile, and the install currently fails

- **Location:** `apps/backend/Dockerfile`, step `npm install --omit=dev --no-audit --no-fund` inside `.medusa/server`.
- **Evidence:**
  - I copied the generated `.medusa/server/package.json` and ran `npm install --package-lock-only --omit=dev`.
  - It fails with `ERESOLVE`: `@medusajs/ui@4.3.0` is pinned in the root, while `@medusajs/draft-order@2.23.1` has the peerOptional `@medusajs/ui@4.3.1`.
  - With `--legacy-peer-deps` it resolves, but without a lockfile.
  - The pnpm `overrides` in the root `package.json` are not applied.
  - `pnpm audit --prod` audits the pnpm lockfile, not what the image would ship.
  - The tree that the image would resolve contains `glob@14.0.2` (GHSA-qxr8-q827-836c, moderate, DoS via brace-expansion limit). 65 moderate advisories are reported in total, all rolling up from `glob` and the packages that depend on it. No high or critical.
- **Impact:** The documented deploy path (`docker compose up -d --build`) does not build as written. The usual workaround would ship an unlocked tree that the CI audit does not describe. `deploy/docker-compose.yml` itself says it has not been tested on a real server.
- **Fix:** Align `@medusajs/ui` to 4.3.1 (or relax the pin). Copy a lockfile into `.medusa/server` (for example `pnpm deploy`, or generate and commit a `package-lock.json`) and use `npm ci`. Re-audit the resulting image tree.

### SEC-09 (Low): `.gitignore` and CI secret scan leave gaps

- **Evidence:** `git check-ignore` reports `NOT-IGNORED` for `apps/backend/.env.production`, `.env.development`, `.env.staging` and `deploy/.env.production`. Only `**/.env` and `*.local` variants are ignored. Medusa's `loadEnv` reads `.env.<NODE_ENV>`, so a developer is likely to create exactly these files. The CI scan in `.github/workflows/ci.yml` greps only for private-key blocks, `AKIA` keys and `ghp_` tokens.
- **Fix:** Ignore `**/.env.*` and keep `!**/.env.template` and `!**/.env.production.example`. Add a gitleaks or trufflehog job to CI.

### SEC-10 (Info): PayFast design notes

- The ITN route answers "unknown payment" for an unknown session id and "rejected" for a known id that fails verification, so it is a session-existence oracle. Session ids are unguessable.
- Session and DB lookups happen before the signature check. There is no IP allow-list and no rate limit on `/hooks/payfast`. This is acceptable because PayFast's server confirmation is the second factor, but see SEC-02.
- `merchant_key` is included in the signed form returned to the browser by the payment session. That is how PayFast's redirect form works, but any holder of the cart id can read it (see SEC-06).
- Outside production, `recordSecret` falls back to `JWT_SECRET` (key reuse in dev only).
- `return_url` and `cancel_url` omit the country code and rely on middleware to redirect (function, not security).
- Logging: `m_payment_id` is stripped to `[\w-]{0,64}` before logging. `payment_status` is logged only after signature and confirmation pass. I found no log-injection path. I sent a newline-containing `m_payment_id` and got a clean 400.
- The live ITN path (signature, then server confirmation, then order creation, with the lock on the session id) was not exercised against the real PayFast hosts. **Unverified.**

### SEC-11 (Info): other surface notes

- The Medusa admin SPA (`/app`) and all `/auth` endpoints are served on the public API domain with no path restriction in the Caddyfile (see SEC-02).
- `/admin/feature-flags` is the only unauthenticated admin route (200). It returns four booleans. This is upstream behaviour and harmless.
- Customer and admin JWTs are separate: a customer token on `/admin/*` returns 401, not 403. All 770 probes were denied, so this is fine.
- Local `connect.sid` has no `Secure` or `SameSite` flags because the backend was running in development mode. Medusa's `express-loader.js` sets `Secure` and `SameSite=lax` in production. I did not confirm that live. **Unverified.**
- `_medusa_cache_id` has no HttpOnly, Secure or SameSite flags. It holds only a random cache key.
- Redis in `deploy/docker-compose.yml` has no password. It is not published to the host, so it is reachable only inside the compose network.
- Postgres and Redis images use unpinned major tags (`postgres:16`, `redis:7`, `caddy:2`).
- Admin file uploads go to `/app/static` and are served from the API origin. Upload is admin-only, so this is not currently exploitable. Keep it admin-only.

## Checked and found OK

- **Admin authz.** 257 admin route files, GET, POST and DELETE each, 771 requests per identity.
  - Unauthenticated: 770 returned 401. The one exception is `/admin/feature-flags` (200), noted in SEC-11.
  - With a customer JWT: the same result, 770 of 771 denied with 401.
  - Custom `GET /admin/sales-summary` returns 401 unauthenticated, 401 as a customer, and 200 with an admin token.
- **Store routes need the publishable key.** All 48 core store routes plus `/store/payfast/status` returned 400 without a key. With a key, protected routes such as `/store/customers/me` returned 401 until a customer token was added.
- **PayFast ITN forgery attempts.** All of these returned 400 `rejected`: a bad signature, a missing signature, a correctly signed body with amount `1.00` when `100.00` was expected, a wrong merchant id, amount `1e2`, an unknown session id, and a JSON body. `GET /hooks/payfast` returns 404. A 5 MB body returns 413. The code compares amounts in cents with a strict `^\d+(\.\d{1,2})?$` check, uses `timingSafeEqual` for signatures, and posts only to a fixed PayFast host (no SSRF). The sandbox validate override is limited to localhost URLs and is refused in production by the config guard.
- **No client control of payment state.** Creating a payment session with forged `payfast_verification`, `m_payment_id`, `amount` and `payfast_form` in `data` produced a session where all of them were ignored and regenerated server-side. The verification record needs an HMAC proof from a server secret.
- **Replay and idempotency.** By code reading: the ITN route skips processing if an order already exists for the cart, and wraps processing in a lock keyed on the session id. I did not replay a real completed payment. **Unverified live.**
- **Compliance gate.**
  - Adding a draft product to a cart is blocked, both through `POST /store/carts/:id/line-items` and through `POST /store/carts` with `items`.
  - A restricted published product cannot be added.
  - The hooks cover add-to-cart, update-line-item and complete-cart.
  - Quantity -5 is rejected. A client-supplied `unit_price` is rejected. A huge quantity fails the inventory check.
  - Draft products do not appear in `/store/search`.
  - Publishing a restricted product through the single and batch update endpoints is blocked. Restricting a published product needs `status: draft` in the same request, which the admin widget does.
- **CORS.** `Origin: http://evil.example` and `Origin: null` receive no `Access-Control-Allow-Origin` on store, admin or auth. `http://localhost:8000` is allowed on the store routes only.
- **Open redirects.** Tested `countryCode` and `country_code` values `//evil.example`, `%2F%2Fevil.example`, `@evil.example`, `https://evil.example`, and `%5Cevil.example` against `/za/payfast/cancel` and `/api/payment-return`. Every redirect stays on the configured origin. Host header injection has no effect because `NEXT_PUBLIC_BASE_URL` takes precedence.
- **XSS.**
  - The only `dangerouslySetInnerHTML` uses are two JSON-LD scripts, where `<` is escaped by `toJsonLd`.
  - A `<script>` payload in the search query is rendered escaped.
  - The cart rejects `<script>` and CRLF in email addresses.
  - Order emails use `esc()` for all customer data.
- **Error leakage.** Backend errors are short JSON messages with no stack traces. The storefront 500 page has no stack. Static traversal attempts return 404. No source maps are exposed.
- **Secrets.**
  - No secret-shaped strings are in the tree or in any of the 25 commits.
  - The local `JWT_SECRET`, `COOKIE_SECRET`, merchant key, publishable key and admin password do not appear in git history or the tree.
  - Real `.env` files are ignored and untracked. Only templates are tracked.
  - `.dockerignore` excludes env files.
  - The client bundle has no server secrets.
  - The only tracked credential is PayFast's public shared sandbox merchant `10000100`, which is documented.
- **Dependencies.** `pnpm audit --prod` reports no known vulnerabilities. I confirmed the audit tool works against a known-vulnerable package. `pnpm audit` (including dev) reports 5, all dev-only and not part of the runtime or the Docker image: `js-yaml` (jest and eslint chains, high), `cross-spawn@7.0.6` (critical rating, but Windows-only command injection in `eslint`, a dev tool), and `minimatch` (moderate). Next.js is 16.4.6 and is clean.
- **Cookies.** `_medusa_jwt` and `_medusa_cart_id` are set `HttpOnly`, `SameSite=lax`, and `Secure` when `NODE_ENV=production`.
- **Production config guard.** Refuses to start in the failure cases listed under SEC-04.
- **Compose.** Postgres and Redis ports are not published. Only Caddy exposes 80 and 443. Secrets come from `deploy/.env`, which is gitignored. No credentials are hard-coded in compose files or Dockerfiles.

## Test artifacts left behind

- A test customer account `sec1796232360@example.com`, plus a few unfinished carts. They are harmless in the local dev database.
- The two temporary products I created for the publish-guard tests were deleted (`DELETE /admin/products/:id` returned `deleted: true` for both). The catalogue is back to 12 products.
- No orders were placed.
