---
paths:
  - "apps/backend/src/api/**/*"
---

# API Conventions

Follow Medusa's own conventions so the admin dashboard, JS SDK and storefront keep working.

- Do not invent a versioning scheme or response envelope. Extend Medusa's `/store`, `/admin` and `/hooks` namespaces
- Custom route paths: kebab-case nouns. JSON field names follow Medusa's snake_case
- List endpoints: use Medusa's `limit`/`offset`/`fields`/`order` query conventions and return `count`
- Money: amounts are in the currency's smallest unit as Medusa defines it for the installed version; confirm against the pricing module docs before writing price code. Currency is ZAR
- Public (store) endpoints must be rate limited where abuse is plausible: login, register, contact/enquiry, checkout, password reset
- Document every custom route in `docs/API_DOCUMENTATION.md` (path, auth, input schema, errors, example)
- Breaking changes to a custom route require an ADR and a storefront update in the same milestone
