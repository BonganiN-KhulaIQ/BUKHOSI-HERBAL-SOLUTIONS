# Product Compliance and Responsible Sales

BUKHOSI sells herbal and wellness products in South Africa. Compliance is a core requirement, not an afterthought. This is project policy, not legal advice. The owner approves the catalogue, and legal review is required before launch.

## Gate

A product may be visible, purchasable or fulfilled only when `compliance_status = approved` in its metadata AND it is published into the public sales channel. States: `draft`, `restricted`, `approved`. Default for any new product: `draft`.

The gate is enforced in the backend (cart, checkout, payment and fulfilment workflows reject non-approved products). Hiding something in the UI is not enforcement.

## Before a product can be `approved`

- Verified product identity, confirmed ingredient list, accurate description
- Approved product imagery supplied by the business
- Usage information and warnings from the business's approved label or product sheet
- Written confirmation (kept in `docs/compliance/<product>.md`, no personal data) of classification (food/drink vs other regulated category), that it can lawfully be advertised, sold and delivered, and that labelling is compliant
- Owner approval of the final catalogue

## Hard stops

- Products containing cannabis, hemp, or other regulated ingredients stay `restricted` (unpublished, not orderable, not payable, not fulfillable) until the owner provides written legal and regulatory clearance. No workarounds, alternative listings, or coded wording
- No therapeutic, medicinal, or disease claims (treats, cures, prevents, relieves a condition) unless the business holds lawful authorisation and substantiation and the owner has approved the exact wording
- No invented company history, certifications, awards, endorsements, testimonials, reviews, or statistics. Use clearly labelled placeholders and ask for real material
- Testimonials need the customer's written permission and must be genuine
- SEO copy follows the same rules: no misleading wellness claims in titles, descriptions, alt text, or structured data

## Site disclosures (ECTA s43, CPA)

Before launch the site must show the supplier's legal name and status, registration number, physical address, contact details, full price including taxes, delivery and payment information, and return/refund and complaints terms. Policy pages are drafted as templates and marked "DRAFT for legal review" until approved.
