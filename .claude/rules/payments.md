---
paths:
  - "apps/backend/src/modules/**/*"
  - "apps/backend/src/api/hooks/**/*"
  - "apps/backend/medusa-config.ts"
  - "apps/storefront/src/modules/checkout/**/*"
---

# Payments

- Gateway: PayFast via a custom Medusa payment provider, sandbox only until the owner approves live credentials (ADR-003). Paystack's community plugin is only a fallback if PayFast proves impractical
- Verify PayFast's current documentation before coding (signature rules, notification validation, refund API). Do not rely on memory
- An order or payment is marked paid ONLY after the gateway's server-to-server notification passes: signature check, amount and currency match against our records, merchant match, and a server-side validation call to the gateway where the gateway offers one. Returning to the storefront success page proves nothing
- Notification handling is idempotent: duplicates, replays and out-of-order messages cannot double-capture, double-decrement stock, or flip a final status
- Never log full request bodies containing personal data or secrets
- Merchant id, merchant key and passphrase live only in backend env vars. Sandbox and live credentials never share a file
- Manual (non-gateway) payment methods, if ever enabled, are labelled as unpaid until staff confirm receipt, and require an ADR
- Every payment change goes through `test-engineer` (independent) and `security-engineer` review before merge
