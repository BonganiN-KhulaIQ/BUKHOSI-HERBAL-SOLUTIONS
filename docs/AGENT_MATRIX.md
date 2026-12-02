# Agent Responsibility Matrix

Loaded agents live in `.claude/agents/`. Parked agents (`project-manager`, `sre-engineer`, `debug-specialist`) are in `.claude/parked/` and are not loaded.

| # | Role | Agent | Model | Writes to | Reports to |
|---|------|-------|-------|-----------|-----------|
| 1 | CTO / Lead Orchestrator | main session | session | integration, merges via PR | Owner |
| 2 | Product Manager | `product-manager` | opus | `docs/PROJECT_OVERVIEW.md`, `docs/REQUIREMENTS.md`, `plans/**` | CTO |
| 3 | Software Architect | `architect` | opus | `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/DATABASE_DESIGN.md` | CTO |
| 4 | Requirements Analyst | `requirements-analyst` | sonnet | `docs/REQUIREMENTS.md`, `plans/**` | CTO |
| 5 | Technical Lead | `tech-lead` | opus | `plans/**` | CTO |
| 6 | Frontend Developer | `frontend-developer` | sonnet | `apps/storefront/src/**` (not SEO files) | Tech Lead |
| 7 | Backend Developer | `backend-developer` | sonnet | `apps/backend/src/{api,workflows,subscribers,jobs,lib}/**` | Tech Lead |
| 8 | Database Engineer | `database-engineer` | sonnet | `apps/backend/src/{modules,links,migration-scripts}/**` | Tech Lead |
| 9 | API Designer | `api-designer` | sonnet | `docs/API_DOCUMENTATION.md` | Tech Lead |
| 10 | E-commerce Specialist (new) | `ecommerce-specialist` | opus | `apps/backend/medusa-config.ts`, ecommerce config/specs | CTO |
| 11 | QA / Test Engineer | `test-engineer` | sonnet | tests, `docs/TESTING_STRATEGY.md` | CTO |
| 12 | Security Engineer | `security-engineer` | sonnet | read-only; `plans/reviews/**`, `docs/SECURITY.md` | CTO |
| 13 | Code Reviewer | `code-reviewer` | opus | read-only; `plans/reviews/**` | CTO |
| 14 | Performance Engineer | `performance-engineer` | sonnet | reports only | CTO |
| 15 | DevOps Engineer | `devops-engineer` | sonnet | `.github/**`, `scripts/**`, `docs/DEPLOYMENT_GUIDE.md` | CTO |
| 16 | Technical Writer | `technical-writer` | sonnet | `docs/**` (others' files excepted), `README.md` | CTO |
| 17 | SEO Specialist (new) | `seo-specialist` | sonnet | sitemap, robots, metadata, JSON-LD, `docs/SEO.md` | CTO |

Rule: one writer per file. A change needed in another agent's files is requested in writing through the CTO.

Independence: `test-engineer` verifies work it did not write. `code-reviewer`, `security-engineer` and `performance-engineer` never edit code.
