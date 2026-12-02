---
paths:
  - "apps/storefront/**/*"
---

# Storefront Development (Next.js 16, React 19, Tailwind 3)

- Next.js must be on a patched version (>= 16.4.1). Do not downgrade
- Use server components and `src/lib/data` server functions for Medusa calls. The Medusa publishable key is the only Medusa credential allowed in the browser. No payment secrets, admin tokens, or private keys in storefront code or `NEXT_PUBLIC_*` variables
- Mobile first. Test at 360px width and up. Touch targets at least 44px
- Accessibility: semantic HTML, one `h1` per page, logical heading order, alt text on all images, visible focus, sufficient colour contrast (WCAG AA), form labels and error messages tied to inputs
- Brand tokens (colours, type, spacing) live in the Tailwind config and design tokens; do not hard-code hex values in components. Palette starts from `docs/BRAND_GUIDELINES.md`
- Do not ship fake or non-functional buttons on critical paths. If a feature is not built, hide it or mark it clearly as unavailable
- Content rule: no invented testimonials, awards, certifications, company history, or health claims. Placeholders must be visibly labelled `PLACEHOLDER` in the source and in rendered text during development. See `product-compliance.md`
- Images: use `next/image`, provide width/height, avoid oversized assets
- Disabled until reviewed (ADR-005): `/ucp/*`, `/buy/*`, `/llms.txt`
