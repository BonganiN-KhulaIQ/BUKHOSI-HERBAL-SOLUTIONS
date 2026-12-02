# Development Workflow and Quality Gates

## Per milestone

1. **Plan** (CTO + tech-lead): what is built, why, files affected (3-5 max), expected outcome, verification commands. CTO approves
2. **Branch/worktree**: one per milestone (`feat/...`). No two agents on the same file
3. **Implement**: owning agent(s), sequentially where they touch related files
4. **Verify**: `test-engineer` runs the tests independently and reports real results
5. **Review gate**: `code-reviewer` and `security-engineer` in parallel (plus `performance-engineer` for storefront/API work). Critical or high findings loop back to step 3
6. **Compliance check** (any change to products, copy, SEO, checkout eligibility): run `/product-compliance-gate`
7. **CTO acceptance**: orchestrator reviews every specialist output before accepting
8. **Pull request** to `main`: CI green (lint, typecheck, tests, audit, secret scan). Human approval required to merge
9. **Report to owner** at the end of each phase: Completed, Outstanding, Issues, Testing, Next steps

## Owner approval required for

Business identity, product information, legal compliance, customer data, payment processing (including going live), hosting expenditure, production deployment.

## Task report format

What is being built; why; files affected; expected outcome; tests to run; whether they passed (with real output summary).

## Branching and commits

See `.claude/rules/git-workflow.md`. No destructive git commands. Nothing deploys without human approval.

## Phases

1 Discovery (done) -> 2 AI team configuration (this) -> 3 Foundation -> 4 Brand + storefront -> 5 Commerce backend -> 6 Integration -> 7 Admin + reporting -> 8 QA -> 9 Deployment preparation -> 10 Handover. Details: `docs/DISCOVERY_REPORT.md` section 13.
