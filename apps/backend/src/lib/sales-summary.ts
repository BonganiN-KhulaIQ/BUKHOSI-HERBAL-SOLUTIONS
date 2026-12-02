/** Sales overview maths. Pure, so it can be tested without a database. */

export type SummaryOrder = {
  id: string;
  display_id?: number;
  created_at: string | Date;
  total: number | string;
  payment_status?: string | null;
  payment_collections?: { status?: string | null }[];
  status?: string | null;
  items?: { product_title?: string | null; title?: string | null; quantity: number; total?: number | string | null; unit_price?: number | string }[];
  shipping_methods?: { name?: string | null }[];
};

export type SalesSummary = {
  from: string;
  to: string;
  orders: number;
  revenue: number;
  average_order: number;
  by_day: { date: string; orders: number; revenue: number }[];
  top_products: { title: string; quantity: number; revenue: number }[];
  by_fulfilment: { method: string; orders: number; revenue: number }[];
  unpaid_orders: number;
};

const num = (v: unknown) => Number(v ?? 0) || 0;
const r2 = (n: number) => Math.round(n * 100) / 100;
const day = (d: string | Date) => new Date(d).toISOString().slice(0, 10);

/** Paid = the payment collection is completed (PayFast confirmed the full amount). */
export const isPaid = (o: SummaryOrder) =>
  o.payment_status === "captured" || (o.payment_collections ?? []).some((c) => c.status === "completed");

/** Counts only paid orders that were not cancelled as sales. */
export function summarise(orders: SummaryOrder[], from: Date, to: Date): SalesSummary {
  const paid = orders.filter((o) => isPaid(o) && o.status !== "canceled");
  const byDay = new Map<string, { orders: number; revenue: number }>();
  const products = new Map<string, { quantity: number; revenue: number }>();
  const fulfil = new Map<string, { orders: number; revenue: number }>();

  for (const o of paid) {
    const t = num(o.total);
    const d = byDay.get(day(o.created_at)) ?? { orders: 0, revenue: 0 };
    d.orders++; d.revenue += t; byDay.set(day(o.created_at), d);

    const m = o.shipping_methods?.[0]?.name ?? "Unknown";
    const f = fulfil.get(m) ?? { orders: 0, revenue: 0 };
    f.orders++; f.revenue += t; fulfil.set(m, f);

    for (const i of o.items ?? []) {
      const title = i.product_title || i.title || "Item";
      const p = products.get(title) ?? { quantity: 0, revenue: 0 };
      p.quantity += i.quantity;
      p.revenue += i.total != null ? num(i.total) : num(i.unit_price) * i.quantity;
      products.set(title, p);
    }
  }
  const revenue = paid.reduce((s, o) => s + num(o.total), 0);
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    orders: paid.length,
    revenue: r2(revenue),
    average_order: paid.length ? r2(revenue / paid.length) : 0,
    by_day: [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, orders: v.orders, revenue: r2(v.revenue) })),
    top_products: [...products].map(([title, v]) => ({ title, quantity: v.quantity, revenue: r2(v.revenue) })).sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity).slice(0, 10),
    by_fulfilment: [...fulfil].map(([method, v]) => ({ method, orders: v.orders, revenue: r2(v.revenue) })).sort((a, b) => b.revenue - a.revenue),
    unpaid_orders: orders.length - paid.length,
  };
}

/** Parses ?from=&to= (YYYY-MM-DD). Defaults to the last 30 days; rejects bad or reversed ranges. */
export function parseRange(from?: unknown, to?: unknown, now = new Date()): { from: Date; to: Date } {
  const end = to ? new Date(`${String(to)}T23:59:59.999Z`) : now;
  const start = from ? new Date(`${String(from)}T00:00:00.000Z`) : new Date(end.getTime() - 30 * 86400000);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) throw new Error("Invalid date range: use from and to as YYYY-MM-DD, from before to");
  if (end.getTime() - start.getTime() > 400 * 86400000) throw new Error("Date range too long: 400 days at most");
  return { from: start, to: end };
}
