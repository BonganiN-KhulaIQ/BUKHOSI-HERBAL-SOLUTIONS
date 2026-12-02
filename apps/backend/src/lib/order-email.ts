/** Order emails: pure rendering, no sending. Neutral wording, no health claims. */

export type EmailOrder = {
  display_id?: number | string;
  email?: string | null;
  total: number | string;
  shipping_total?: number | string;
  items?: { title?: string | null; product_title?: string | null; quantity: number; unit_price: number | string }[];
  shipping_address?: { first_name?: string | null; last_name?: string | null; address_1?: string | null; city?: string | null; postal_code?: string | null; phone?: string | null } | null;
  shipping_methods?: { name?: string | null }[];
};

export const CONTACT = {
  whatsapp: "076 343 9060",
  phone: "082 909 1882",
  collectionAddress: "Stand no 7199, Ext 4, Matsulu, 1203",
};

export const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export const rand = (v: unknown) => `R${Number(v ?? 0).toFixed(2)}`;

const lines = (o: EmailOrder) =>
  (o.items ?? []).map((i) => ({ name: i.product_title || i.title || "Item", qty: i.quantity, total: Number(i.unit_price) * i.quantity }));

const method = (o: EmailOrder) => o.shipping_methods?.[0]?.name ?? "";
const isDelivery = (o: EmailOrder) => /delivery/i.test(method(o));
const orderNo = (o: EmailOrder) => `#${o.display_id ?? ""}`.trim();

function fulfilmentText(o: EmailOrder) {
  if (isDelivery(o)) {
    const a = o.shipping_address;
    const where = [a?.address_1, a?.city, a?.postal_code].filter(Boolean).join(", ");
    return `Local delivery to: ${where}. We will contact you to confirm the delivery time.`;
  }
  return `Collection from ${CONTACT.collectionAddress}. We will contact you to confirm when it is ready.`;
}

export function customerOrderEmail(o: EmailOrder) {
  const items = lines(o);
  const name = o.shipping_address?.first_name ? ` ${o.shipping_address.first_name}` : "";
  const subject = `Your BUKHOSI Herbal Solutions order ${orderNo(o)}`;
  const text = [
    `Hi${name}, thank you for your order ${orderNo(o)}. We have received your payment.`,
    "",
    ...items.map((i) => `${i.qty} x ${i.name}  ${rand(i.total)}`),
    o.shipping_total !== undefined ? `Delivery: ${rand(o.shipping_total)}` : "",
    `Total paid: ${rand(o.total)}`,
    "",
    fulfilmentText(o),
    "",
    `Questions? WhatsApp ${CONTACT.whatsapp} or call ${CONTACT.phone}.`,
    "BUKHOSI Herbal Solutions",
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#222">
<h2 style="color:#0c4300">Thank you for your order ${esc(orderNo(o))}</h2>
<p>Hi${esc(name)}, we have received your payment.</p>
<table style="width:100%;border-collapse:collapse">${items
    .map((i) => `<tr><td style="padding:4px 0">${esc(i.qty)} &times; ${esc(i.name)}</td><td style="text-align:right">${esc(rand(i.total))}</td></tr>`)
    .join("")}
${o.shipping_total !== undefined ? `<tr><td style="padding:4px 0">Delivery</td><td style="text-align:right">${esc(rand(o.shipping_total))}</td></tr>` : ""}
<tr><td style="padding-top:8px"><strong>Total paid</strong></td><td style="text-align:right;padding-top:8px"><strong>${esc(rand(o.total))}</strong></td></tr></table>
<p>${esc(fulfilmentText(o))}</p>
<p>Questions? WhatsApp ${esc(CONTACT.whatsapp)} or call ${esc(CONTACT.phone)}.</p>
<p style="color:#666">BUKHOSI Herbal Solutions</p></div>`;
  return { subject, text, html };
}

export function ownerOrderEmail(o: EmailOrder) {
  const items = lines(o);
  const a = o.shipping_address;
  const subject = `New paid order ${orderNo(o)} (${rand(o.total)})`;
  const text = [
    `New paid order ${orderNo(o)}.`,
    `Customer: ${[a?.first_name, a?.last_name].filter(Boolean).join(" ")}  ${o.email ?? ""}  ${a?.phone ?? ""}`,
    `Fulfilment: ${method(o)}. ${fulfilmentText(o)}`,
    ...items.map((i) => `${i.qty} x ${i.name}`),
    `Total: ${rand(o.total)}`,
  ].join("\n");
  const html = `<pre style="font-family:Arial,sans-serif">${esc(text)}</pre>`;
  return { subject, text, html };
}
