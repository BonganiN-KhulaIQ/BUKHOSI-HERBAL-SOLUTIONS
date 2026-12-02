---
paths:
  - "apps/backend/src/modules/**/*"
  - "apps/backend/src/links/**/*"
  - "apps/backend/src/migration-scripts/**/*"
---

# Database Development (Medusa modules, PostgreSQL 15+)

- Data models are defined with Medusa's DML inside a custom module (`src/modules/<name>`). Do not hand-edit tables that belong to Medusa commerce modules
- Relate a custom module to a commerce module with a module link in `src/links`, not a foreign key across module boundaries
- Generate migrations with the Medusa CLI (`medusa db:generate <module>`), review the SQL, and commit them. Run with `medusa db:migrate`. Never edit an applied migration; add a new one
- Migrations must be safe on a database with real orders: no destructive changes without an ADR, a backup step, and owner approval
- Seed/migration scripts must not contain real customer data. The starter's demo seed (EUR, European regions, demo products, default policy values) must not run in staging or production
- Personal data (customer name, address, phone, email) is only stored where Medusa already stores it, or where a documented purpose requires it. See `popia-privacy.md`
- Never store card numbers, CVV, or bank credentials anywhere
