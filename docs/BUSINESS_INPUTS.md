# Business inputs received from the owner (2 December 2026)

Sources: logo image (`logo-source.jpg`) and "Bukhosi Herbal Solutions Catalog" PDF (8 pages). Nothing below has been changed or embellished; items needing a decision are in "Open questions".

## Business details (from logo and catalog)
- Trading name: BUKHOSI Herbal Solutions. Tagline: "Natural healing • Better living"
- Address on logo: Stand no 7199, Ext 4, Matsulu, 1203
- Logo phone: 082 909 1882. Logo email: on the logo image
- Catalog WhatsApp and ordering number: 076 343 9060
- Current ordering method: WhatsApp message, then confirm delivery or collection
- Legal entity name, registration number, VAT status: **not supplied**

## Catalog (prices in ZAR as printed)
| Product | Group | Price | Status in catalog |
|---|---|---|---|
| Dandelion Root Tea | Herbal teas | R180 | Complete |
| Hibiscus Tea | Herbal teas | R100 | Complete |
| Soursop Leaf (organic) | Herbal teas | R120 | Complete |
| Moringa Powder | Plant powders | R100 | Photo marked "needed" |
| Ashwagandha Powder (organic) | Plant powders | R100 | Complete |
| Cat's Claw | Plant powders | R180 | Complete |
| Marine Collagen Powder | Beauty & body | R180 | Complete |
| Natural Carrot Oil (organic) | Beauty & body | R60 | Complete |
| Skin Soap | Beauty & body | R80 | Name unconfirmed, no description, photo needed |
| Lady Bloom Juice 500 ml | Bloom juices | R180 | Complete |
| King Bloom Juice 500 ml | Bloom juices | R180 | Complete |
| Activated Charcoal | Natural extras | R100 | Complete |
| (unnamed product) | Natural extras | R140 | Placeholder |
| (unnamed product) | Natural extras | R180 | Placeholder |

Catalog says "fourteen products"; twelve are named. Not supplied: ingredients lists, sizes/weights (except 500 ml juices), batch/expiry, allergens, directions and warnings per product, stock quantities, delivery prices and areas, return policy.

## Compliance review (for owner and legal adviser; not legal advice)
1. **Cannabis-leaf imagery** is prominent in the logo (large leaf and in the "O"). Commercial sale of cannabis products is not lawful in South Africa, and branding that suggests cannabis may draw regulator, payment-gateway and advertising-standards attention. Need to know whether any product contains cannabis or hemp, and whether the logo is to be used on the site and payment pages.
2. **Wellness claims** in catalog wording, to be approved or toned down before publishing: calm/restful sleep (Ashwagandha), joint comfort, digestion and immune wellness (Cat's Claw), women's wellness and feminine vitality (Lady Bloom), vitality, stamina, strength (King Bloom), skin/hair/nails/joint and bone health (Collagen), "everyday digestion and wellness" (Dandelion). Claims about treating or supporting health conditions can fall under medicine/foodstuff labelling rules.
3. **Disclaimer on last page** already states the products are not SAHPRA-evaluated and not for diagnosing, treating, curing or preventing disease. It will be shown on the site once the owner confirms the wording.
4. "Organic" is stated for three products. A certificate or evidence is needed before the word is published.
5. "100% KHANYI" appears as a label on many products and is not explained.

## Site handling until answered
- All products load as `draft` (not published, not orderable). Nothing goes live from this file alone.
- Cannabis-related and any other regulated items stay `restricted`.
- The logo is not used on the public site until question 1 is answered.

## Open questions
See the chat message of 2 December 2026; answers are recorded in `docs/PROGRESS.md`.

## Owner answers, 2 December 2026
- Cannabis/hemp products are not in this catalog; a Hemp council certificate exists for the hemp products only.
- Legal name as shown on the logo. Registration number and VAT status still missing.
- Ingredients lists do not exist yet.
- No organic certificate for catalog products, so "organic" is dropped from the site copy.
- "100% KHANYI" to be ignored.

## Placeholders awaiting owner text (2 December 2026)
- Return policy: `apps/storefront/src/lib/business-details.ts` (`returnPolicyParagraphs`). Empty shows a "coming soon" message with the contact numbers.
- Company registration number: same file (`registrationNumber`). Empty shows nothing; once set it appears in the footer.
- VAT status, product names for the two unnamed items and the soap, ingredients, sizes, stock: deferred by the owner to a later stage.
- PayFast sandbox account: owner has none yet. The shared public PayFast sandbox (merchant 10000100) is used for development; swap in the owner's own sandbox values in `apps/backend/.env` later.

## Stock and email (2 December 2026)
- Stock: 1 of each published product until the owner gives real numbers (set in the admin under Inventory).
- Emails: SendGrid chosen. Owner to create the account, an API key and a verified sender address.
