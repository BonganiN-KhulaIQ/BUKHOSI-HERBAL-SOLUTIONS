---
paths:
  - "apps/backend/src/**/*"
---

# Error Handling

- Throw `MedusaError` with the appropriate type (`INVALID_DATA`, `NOT_FOUND`, `NOT_ALLOWED`, `UNAUTHORIZED`, `CONFLICT`, `UNEXPECTED_STATE`, etc.) in workflows and services. Medusa maps these to HTTP status codes; do not re-map by hand
- Use correct status semantics: never return 200 with an error body
- Never expose stack traces, SQL, provider responses, or secrets to clients. Log the full error internally with context (order id, payment id), return a safe message
- Do not swallow errors. Do not suppress type or lint errors to make a build pass
- Payment and webhook failures are logged as security-relevant events and must be recoverable: a failed or duplicate notification must never leave an order in an ambiguous paid state
- Storefront: show clear, non-technical messages; provide a retry path at checkout; never lose the cart because of an error
