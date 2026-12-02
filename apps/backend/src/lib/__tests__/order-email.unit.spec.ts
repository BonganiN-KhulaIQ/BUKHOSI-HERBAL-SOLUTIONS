import { customerOrderEmail, ownerOrderEmail, esc } from "../order-email";

const order: any = {
  display_id: 12, email: "a@b.co", total: 115, shipping_total: 15,
  items: [{ title: "Hibiscus Tea", product_title: "Hibiscus Tea", quantity: 1, unit_price: 100 }],
  shipping_address: { first_name: "Jo <b>", last_name: "T", address_1: "1 St", city: "Matsulu", postal_code: "1203", phone: "082" },
  shipping_methods: [{ name: "Local delivery" }],
};

describe("order emails", () => {
  it("customer email has the order number, items, totals and delivery text", () => {
    const e = customerOrderEmail(order);
    expect(e.subject).toContain("#12");
    expect(e.text).toContain("1 x Hibiscus Tea");
    expect(e.text).toContain("Total paid: R115.00");
    expect(e.text).toContain("Local delivery to: 1 St, Matsulu, 1203");
    expect(e.html).toContain("R115.00");
  });
  it("collection orders show the collection address", () => {
    const e = customerOrderEmail({ ...order, shipping_methods: [{ name: "Collection" }], shipping_total: 0 });
    expect(e.text).toContain("Collection from Stand no 7199");
  });
  it("escapes customer-supplied text in HTML", () => {
    const e = customerOrderEmail(order);
    expect(e.html).not.toContain("<b>");
    expect(e.html).toContain("&lt;b&gt;");
    expect(esc(`"&'<`)).toBe("&quot;&amp;&#39;&lt;");
  });
  it("owner email names the customer and fulfilment", () => {
    const e = ownerOrderEmail(order);
    expect(e.subject).toBe("New paid order #12 (R115.00)");
    expect(e.text).toContain("Local delivery");
    expect(e.text).toContain("082");
  });
  it("makes no health claims", () => {
    const all = JSON.stringify([customerOrderEmail(order), ownerOrderEmail(order)]).toLowerCase();
    expect(all).not.toMatch(/heal|cure|treat|organic|khanyi/);
  });
});
