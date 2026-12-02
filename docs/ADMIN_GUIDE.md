# BUKHOSI Herbal Solutions: shop admin guide (owner)

Open the admin at `<backend address>/app` and sign in with your admin email and password.

## Daily jobs
- **Orders:** Orders in the left menu. An order appears only after PayFast confirmed the payment. You also get a "New paid order" email (once email is set up). Check whether it is Collection or Local delivery and contact the customer to arrange a time.
- **Stock:** Inventory, then the product, then edit the quantity. A product with 0 in stock shows as unavailable on the shop.
- **Sales overview:** the "Sales overview" item in the left menu. Pick dates and press Update. It counts paid orders only: revenue, average order, best sellers, collection versus delivery, and sales per day.

## Putting a product on the shop, or taking it off
1. Products, then the product.
2. **Selling status** box (right-hand side):
   - **Approved for sale:** can be bought on the live shop.
   - **Pending review:** can be bought only while PayFast is in test mode. Use this until ingredients and legal checks are done.
   - **Restricted:** taken off the shop at once (set to draft) and can never be bought or published until you change this.
3. **Published / Draft** (top of the page) controls whether the product is visible. A restricted product cannot be published.

All 11 current products are "Pending review". Before the shop goes live they must be set to "Approved" one by one, after you have supplied ingredients and checked the wording with a legal adviser.

## Staff accounts and access
The shop uses Medusa's standard admin users (decision ADR-004, "Option A"). **Every admin user can do everything**: change prices, products, stock, orders, and create or remove other admin users. There are no limited roles. Give admin access only to people you fully trust, use a strong unique password for each person, and never share one login between people. Add or remove users under Settings, then Users.

## Things the admin does not do
- Refunds: PayFast does not refund automatically from the shop. Make refunds in the PayFast dashboard, then mark the order accordingly.
- Return policy and company registration number: edited in the storefront file `business-details.ts` (ask your developer).
