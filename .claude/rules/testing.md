# Testing Standards

## Requirements

These targets apply at **MVP** and **Production** maturity. At **PoC** maturity, focus on smoke tests for critical paths — see the maturity expectations table in the root CLAUDE.md.

- All new code must include tests before merge
- Bug fixes must include a regression test that fails without the fix
- Minimum coverage target: 80% line coverage for new code (MVP/Production)

## Test Naming
Format: `should <expected behavior> when <condition>`

```
should return 404 when user is not found
should validate email format when registering
should retry on transient network failure
```

## Structure
- Follow Arrange-Act-Assert (AAA) pattern
- One assertion concept per test (multiple assertions OK if testing one behavior)
- Use descriptive test group names that read as specifications

## Isolation
- Tests must not depend on execution order
- Tests must not share mutable state
- Mock external services and I/O at boundaries
- Use factories or fixtures for test data, not raw literals
- Clean up any resources created during tests

## Types
- **Unit tests:** Test individual functions/modules in isolation
- **Integration tests:** Test module interactions and API boundaries
- **End-to-end tests:** Test critical user flows through the full stack

## Files
- Backend: follow Medusa's Jest layout. Unit tests `src/**/__tests__/*.unit.spec.ts`, module tests `src/modules/*/__tests__`, HTTP integration tests `apps/backend/integration-tests/http/*.spec.ts` (run with `pnpm run test:unit`, `test:integration:modules`, `test:integration:http` from `apps/backend`)
- Storefront has no test suite in the starter. Add Playwright end-to-end tests under `tests/e2e/` for the customer journeys

## BUKHOSI requirements

- Never claim a feature works without running its test. Report real results: test name, expected, actual, pass/fail, issue, resolution. Do not invent results
- Payments: tests cover signature failure, duplicate notification, out-of-order notification, amount mismatch, cancelled and failed payments, and "customer returns without paying"
- Inventory: tests cover overselling prevention and stock decrement only after confirmed payment (or the reservation rule chosen in the ADR)
- Compliance gate: tests prove that an unapproved or restricted product cannot be added to a cart, checked out, paid for, or fulfilled, via the API as well as the UI
- Security: unauthenticated and customer tokens are rejected on every custom `/admin` route
- A critical failure blocks release
