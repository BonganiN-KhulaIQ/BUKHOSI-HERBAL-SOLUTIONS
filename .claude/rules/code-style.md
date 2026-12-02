# Code Style

Scope: all TypeScript in this repository (backend and storefront).

## General

- Never use emojis in code, comments, commits, docs, PRs, or agent output
- The linters and formatters shipped with the Medusa DTC starter are the source of truth: `apps/backend` uses `medusa lint`, `apps/storefront` uses ESLint (flat config) and Prettier (`semi: false`). Run them; do not hand-format against them
- Self-documenting code; comments explain "why", never "what"
- TODO format: `// TODO(owner): description`. Do not leave TODOs on critical paths (payments, checkout, compliance)

## TypeScript

- Strict mode on. Avoid `any`; use `unknown` and narrow
- Explicit return types on exported functions
- Prefer early returns; `const` by default; never `var`
- Validate every external input (request bodies, query params, webhooks, env vars) with zod at the boundary
- No `console.log` in committed code; use the Medusa logger on the backend

## Naming

| Type | Convention | Example |
|------|------------|---------|
| Components, types, interfaces | PascalCase (no `I` prefix) | `ProductCard` |
| Functions, variables | camelCase | `getCartTotal` |
| Constants | UPPER_SNAKE_CASE | `MAX_LINE_ITEM_QUANTITY` |
| Files | kebab-case | `product-card.tsx` |
| Booleans | `is`, `has`, `should`, `can` prefix | `isPublished` |

## Imports

- External libraries, then internal aliases, then relative imports
- Named exports for shared modules; Next.js route files keep the default exports the framework requires
- No circular imports

## Existing code

Match the conventions of the surrounding starter code. Do not reformat files you are not otherwise changing.
