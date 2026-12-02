import { parseRange, summarise } from "../sales-summary";

const o = (id: string, total: number, over: any = {}) => ({
  id, created_at: "2026-12-01T10:00:00Z", total, payment_status: "captured", status: "pending",
  items: [{ product_title: "Hibiscus Tea", quantity: 1, total: 100 }],
  shipping_methods: [{ name: "Collection" }], ...over,
});
describe("isPaid", () => {
  it("uses the completed payment collection", () => {
    const s = summarise([o("1", 100, { payment_status: undefined, payment_collections: [{ status: "completed" }] }), o("2", 100, { payment_status: undefined, payment_collections: [{ status: "not_paid" }] })], new Date("2026-11-01"), new Date("2026-12-31"));
    expect(s.orders).toBe(1); expect(s.unpaid_orders).toBe(1);
  });
});
const range = { from: new Date("2026-11-01"), to: new Date("2026-12-31") };

describe("summarise", () => {
  it("counts only captured, non-cancelled orders", () => {
    const s = summarise([o("1", 100), o("2", 115, { payment_status: "not_paid" }), o("3", 50, { status: "canceled" })], range.from, range.to);
    expect(s.orders).toBe(1); expect(s.revenue).toBe(100); expect(s.unpaid_orders).toBe(2);
  });
  it("computes average, products, fulfilment and days", () => {
    const s = summarise([
      o("1", 100), o("2", 115, { shipping_methods: [{ name: "Local delivery" }], created_at: "2026-12-02T08:00:00Z", items: [{ product_title: "Hibiscus Tea", quantity: 1, total: 100 }, { product_title: "Moringa", quantity: 2, total: 250 }] }),
    ], range.from, range.to);
    expect(s.average_order).toBe(107.5);
    expect(s.top_products[0]).toEqual({ title: "Moringa", quantity: 2, revenue: 250 });
    expect(s.top_products.find((p) => p.title === "Hibiscus Tea")).toMatchObject({ quantity: 2, revenue: 200 });
    expect(s.by_fulfilment.map((f) => f.method).sort()).toEqual(["Collection", "Local delivery"]);
    expect(s.by_day.map((d) => d.date)).toEqual(["2026-12-01", "2026-12-02"]);
  });
  it("handles no orders and string amounts", () => {
    expect(summarise([], range.from, range.to)).toMatchObject({ orders: 0, revenue: 0, average_order: 0 });
    expect(summarise([o("1", "99.5" as any)], range.from, range.to).revenue).toBe(99.5);
  });
});

describe("parseRange", () => {
  const now = new Date("2026-12-02T12:00:00Z");
  it("defaults to the last 30 days", () => {
    const r = parseRange(undefined, undefined, now);
    expect(Math.round((r.to.getTime() - r.from.getTime()) / 86400000)).toBe(30);
  });
  it.each([["bad", "2026-12-01"], ["2026-12-05", "2026-12-01"], ["2020-01-01", "2026-12-01"]])("rejects %p to %p", (f, t) => {
    expect(() => parseRange(f, t, now)).toThrow();
  });
  it("includes the whole last day", () => {
    expect(parseRange("2026-12-01", "2026-12-02", now).to.toISOString()).toBe("2026-12-02T23:59:59.999Z");
  });
});
