---
description: Checklist for approving, restricting or publishing a BUKHOSI product, and for reviewing any change that touches catalogue visibility, product copy, SEO text or checkout eligibility.
user_invocable: true
---

# Product Compliance Gate

Use before any product moves to `approved`, and when reviewing changes to product copy, metadata, imagery, sales channels or checkout rules. Policy: `.claude/rules/product-compliance.md`. This is a project checklist, not legal advice.

## Per product

1. Identity: name, variants, size, batch/label information from the owner. Source recorded
2. Ingredients confirmed by the owner. Any cannabis, hemp, or other regulated ingredient? If yes or unsure: STOP, status `restricted`
3. Description and usage text taken from approved label/product sheet. Search the text for claims: treats, cures, prevents, heals, detox, boosts immunity, relieves, anti-anything, or any condition name. Any hit: remove or get written owner approval and legal confirmation
4. Imagery supplied and approved by the business
5. Classification and lawful-to-sell confirmation recorded in `docs/compliance/<product>.md`
6. Price, VAT treatment, stock supplied by the owner (no invented values)
7. Owner approval recorded (date, who)
8. Only then: set `compliance_status=approved` and publish to the public sales channel

## Per change (reviewers)

- No product visible, searchable, in sitemap/structured data, carted, payable or fulfillable unless approved
- Backend enforcement exists and has a test; UI-only hiding is a failure
- No invented testimonials, certifications, awards, history or statistics
- Policy pages still marked DRAFT until legal approval is recorded

## Output

Report: product, each check pass/fail with evidence, decision (approve / keep draft / restrict), what is needed from the owner.
