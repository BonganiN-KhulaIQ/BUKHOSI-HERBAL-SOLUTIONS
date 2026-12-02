# Security Baseline

## Secrets
- Never hardcode secrets, API keys, tokens, or passwords in source code
- Use environment variables or a secrets manager
- Add `.env` files to `.gitignore`
- Rotate credentials immediately if exposed

## Input Handling
- Validate and sanitize all external input at system boundaries
- Use parameterized queries for all database operations — never string concatenation
- Encode output contextually (HTML, URL, JS) to prevent XSS
- Set appropriate Content-Security-Policy headers

## Authentication & Authorization
- Hash passwords with bcrypt/scrypt/argon2 (never MD5/SHA for passwords)
- Implement rate limiting on authentication endpoints
- Use short-lived tokens with refresh rotation
- Enforce least-privilege access on all operations

## Transport
- HTTPS only in production — enforce via HSTS headers
- Validate TLS certificates; do not disable certificate verification
- Set `Secure`, `HttpOnly`, and `SameSite` flags on cookies

## Dependencies
- Pin dependency versions in lock files
- Review new dependencies before adding (check maintenance, license, security history)
- Run dependency vulnerability scanning in CI (`npm audit`, `trivy`, etc.)

## Logging
- Log security-relevant events: authentication, authorization failures, input validation failures
- See `observability.md` for the full "What NEVER to Log" list and structured logging standards

## BUKHOSI additions

- Payment secrets, merchant keys, webhook secrets, `JWT_SECRET`, `COOKIE_SECRET` exist only in backend environment variables or the host's secret store. Never in storefront code, `NEXT_PUBLIC_*`, logs, commits, tests, or chat
- Production must fail to start if secrets are empty or placeholder values
- CORS lists contain only our own origins (remove the starter's `docs.medusajs.com` entries for staging and production)
- Admin accounts: strong unique passwords; staff accounts only for named people; remove an account when the person leaves (RBAC is not enabled, see ADR-004)
- `pnpm audit --prod` runs in CI. High or critical findings in production dependencies block merge unless triaged in `docs/SECURITY.md` with a reason and an expiry date
- Only hosted or gateway-redirect payment pages. We never receive or store card data
