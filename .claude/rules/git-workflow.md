# Git Workflow

## Branch Naming
Format: `type/short-description`

Types: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`

Examples:
- `feat/user-authentication`
- `fix/login-redirect-loop`
- `refactor/extract-payment-service`
- `docs/architecture`
- `docs/technical-design-phase-1`
- `docs/work-breakdown-phase-1`
- `docs/requirements`

## Commit Messages
Follow Conventional Commits:

```
type(scope): short description

Optional body explaining why, not what.

Optional footer (e.g., BREAKING CHANGE, Closes #123)
```

- Subject line: imperative mood, lowercase, no period, max 72 characters
- Body: wrap at 80 characters
- One logical change per commit (atomic commits)

## Attribution

Commits and pull requests made through Claude Code carry the attribution lines that the Claude Code environment specifies for the session (the `Co-Authored-By` and session lines for commits, the generated-with line for PR descriptions). Do not add a second, duplicate trailer scheme. The scaffold's `prepare-commit-msg` hook was removed for this reason.

## Branches and merging

- One branch (or Git worktree) per milestone; no two agents edit the same file at the same time
- Nothing merges to `main` without a pull request, passing CI, review by `code-reviewer` and `security-engineer`, and human approval
- Never deploy to production without explicit owner approval

## Rules
- Never commit secrets, credentials, API keys, or `.env` files
- Never force-push to `main` or `master`
- Rebase feature branches onto main before merging (prefer linear history)
- Delete feature branches after merge
- Tag releases with semantic versioning (`v1.2.3`)
