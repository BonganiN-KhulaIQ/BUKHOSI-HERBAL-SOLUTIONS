// Local end-to-end check of checkout + PayFast notification handling.
// Needs: backend running with PAYFAST_SANDBOX_VALIDATE_URL=http://localhost:9911/validate
// (this script serves a fake PayFast confirmation there), seeded catalog, local admin.
// Usage: PK=<publishable key> ADMIN_EMAIL=.. ADMIN_PW=.. node scripts-e2e/payfast-sandbox-e2e.mjs
import http from "node:http";
import { createHash } from "node:crypto";

const API = process.env.API ?? "http://localhost:9000";
const PK = process.env.PK;
const results = [];
const check = (name, ok, extra = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name} ${extra}`); };

let validateReply = "VALID";
const fake = http.createServer((req, res) => { req.resume(); req.on("end", () => res.end(validateReply)); }).listen(9911);

const j = async (path, { method = "GET", body, token } = {}) => {
  const r = await fetch(API + path, {
    method,
    headers: { "content-type": "application/json", "x-publishable-api-key": PK, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null; try { data = await r.json(); } catch {}
  return { status: r.status, data };
};
const enc = (s) => encodeURIComponent(s).replace(/[!'()*~]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()).replace(/%20/g, "+");
const itn = (pairs, pass = "") => {
  const s = pairs.map(([k, v]) => `${k}=${enc(v)}`).join("&") + (pass ? `&passphrase=${enc(pass)}` : "");
  return new URLSearchParams([...pairs, ["signature", createHash("md5").update(s).digest("hex")]]).toString();
};
const postItn = (body) => fetch(API + "/hooks/payfast", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body });

const { data: tok } = await (await fetch(API + "/auth/user/emailpass", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PW }) })).json().then((d) => ({ data: d }));
const admin = tok.token;

const regions = (await j("/store/regions")).data.regions;
const region = regions[0];
const prods = (await j(`/store/products?handle=hibiscus-tea&fields=*variants`)).data.products;
const variant = prods[0].variants[0].id;

const cart = (await j("/store/carts", { method: "POST", body: { region_id: region.id, email: "test@example.com" } })).data.cart;
const add = await j(`/store/carts/${cart.id}/line-items`, { method: "POST", body: { variant_id: variant, quantity: 1 } });
check("add approved/sandbox-orderable product to cart", add.status === 200);

const addr = { first_name: "Test", last_name: "Buyer", address_1: "1 Test St", city: "Matsulu", country_code: "za", postal_code: "1203", phone: "0820000000" };
await j(`/store/carts/${cart.id}`, { method: "POST", body: { shipping_address: addr, billing_address: addr } });
const opts = (await j(`/store/shipping-options?cart_id=${cart.id}`)).data.shipping_options;
const coll = opts.find((o) => o.name === "Collection");
check("collection (R0) and local delivery (R15) offered for Matsulu", opts.length === 2 && coll?.amount === 0 && opts.find((o) => o.name === "Local delivery")?.amount === 15, JSON.stringify(opts.map((o) => [o.name, o.amount])));
await j(`/store/carts/${cart.id}/shipping-methods`, { method: "POST", body: { option_id: coll.id } });

const pc = (await j("/store/payment-collections", { method: "POST", body: { cart_id: cart.id } })).data.payment_collection;
const sess = (await j(`/store/payment-collections/${pc.id}/payment-sessions`, { method: "POST", body: { provider_id: "pp_payfast_payfast", data: { payfast_verification: { status: "COMPLETE", amount_gross: "100.00" } } } })).data.payment_collection.payment_sessions[0];
const form = sess.data.payfast_form;
const total = (await j(`/store/carts/${cart.id}`)).data.cart.total;
check("session form amount equals cart total", Number(sess.data.amount) === Number(total), `${sess.data.amount} vs ${total}`);
check("client cannot inject verification", !sess.data.payfast_verification);
check("form has signature, no passphrase", form.fields.at(-1)[0] === "signature" && !form.fields.some(([k]) => k === "passphrase"));
check("m_payment_id equals session id", sess.data.m_payment_id === sess.id, `${sess.data.m_payment_id} / ${sess.id}`);

const early = await j(`/store/carts/${cart.id}/complete`, { method: "POST" });
check("cart cannot complete before verified notification", early.data?.type !== "order", `type=${early.data?.type}`);

const base = [["m_payment_id", sess.id], ["pf_payment_id", "1089250"], ["payment_status", "COMPLETE"], ["item_name", "BUKHOSI order"], ["amount_gross", Number(total).toFixed(2)], ["amount_fee", "-3.00"], ["amount_net", "97.00"], ["merchant_id", process.env.MERCHANT_ID ?? "10000100"]];
const statusOf = async () => (await j(`/store/payfast/status?cart_id=${cart.id}`)).data.order_id;

let r = await postItn(itn(base).replace(/signature=[a-f0-9]+/, "signature=" + "0".repeat(32)));
check("bad signature rejected", r.status === 400); check("no order yet", !(await statusOf()));
r = await postItn(itn(base.map(([k, v]) => [k, k === "amount_gross" ? "1.00" : v])));
check("wrong amount rejected", r.status === 400); check("still no order", !(await statusOf()));
validateReply = "INVALID";
r = await postItn(itn(base));
check("PayFast server-confirmation INVALID rejected", r.status === 400); check("still no order", !(await statusOf()));
validateReply = "VALID";
r = await postItn(itn(base.map(([k, v]) => [k, k === "payment_status" ? "FAILED" : v])));
check("FAILED status acknowledged, not paid", r.status === 200 && !(await statusOf()));
r = await postItn(itn(base.map(([k, v]) => [k, k === "m_payment_id" ? "ps_unknown" : v])));
check("unknown payment reference rejected", r.status === 400);

r = await postItn(itn(base));
check("valid COMPLETE notification accepted", r.status === 200, `status=${r.status}`);
let orderId = null;
for (let i = 0; i < 20 && !orderId; i++) { orderId = await statusOf(); if (!orderId) await new Promise((s) => setTimeout(s, 500)); }
check("order created only after verified notification", !!orderId, String(orderId));
r = await postItn(itn(base));
const orderId2 = await statusOf();
check("replayed notification is idempotent", r.status === 200 && orderId2 === orderId);
{
  const burst = await Promise.all(Array.from({ length: 5 }, () => postItn(itn(base))));
  check("5 parallel replays: all acknowledged, same single order", burst.every((x) => x.status === 200) && (await statusOf()) === orderId, burst.map((x) => x.status).join(","));
}
if (orderId) {
  const o = (await j(`/admin/orders/${orderId}?fields=payment_status,total,payment_collections.payments.captured_at`, { token: admin })).data.order;
  check("order payment captured, total matches", o.payment_status === "captured" && Number(o.total) === Number(total), `${o.payment_status} ${o.total}`);
}

// Compliance gate
const { data: all } = await j(`/admin/products?handle=king-bloom-juice`, { token: admin });
const pid = all.products[0].id;
const kv = (await j(`/store/products?handle=king-bloom-juice&fields=*variants`)).data.products[0].variants[0].id;
await j(`/admin/products/${pid}`, { method: "POST", token: admin, body: { status: "draft", metadata: { compliance_status: "restricted" } } });
const c2 = (await j("/store/carts", { method: "POST", body: { region_id: region.id } })).data.cart;
const blocked = await j(`/store/carts/${c2.id}/line-items`, { method: "POST", body: { variant_id: kv, quantity: 1 } });
check("restricted product cannot be added to cart", blocked.status >= 400, `status=${blocked.status} ${blocked.data?.message ?? ""}`);
await j(`/admin/products/${pid}`, { method: "POST", token: admin, body: { status: "published", metadata: { compliance_status: "pending_review" } } });

// Restricted AFTER carting: paid at PayFast but must not become an order, and PayFast must not retry forever.
{
  const c3 = (await j("/store/carts", { method: "POST", body: { region_id: region.id, email: "late@example.com" } })).data.cart;
  await j(`/store/carts/${c3.id}/line-items`, { method: "POST", body: { variant_id: kv, quantity: 1 } });
  await j(`/store/carts/${c3.id}`, { method: "POST", body: { shipping_address: addr, billing_address: addr } });
  const o3 = (await j(`/store/shipping-options?cart_id=${c3.id}`)).data.shipping_options;
  await j(`/store/carts/${c3.id}/shipping-methods`, { method: "POST", body: { option_id: o3.find((o) => o.name === "Collection").id } });
  const pc3 = (await j("/store/payment-collections", { method: "POST", body: { cart_id: c3.id } })).data.payment_collection;
  const s3 = (await j(`/store/payment-collections/${pc3.id}/payment-sessions`, { method: "POST", body: { provider_id: "pp_payfast_payfast" } })).data.payment_collection.payment_sessions[0];
  const t3 = (await j(`/store/carts/${c3.id}`)).data.cart.total;
  await j(`/admin/products/${pid}`, { method: "POST", token: admin, body: { status: "draft", metadata: { compliance_status: "restricted" } } });
  const comp = await j(`/store/carts/${c3.id}/complete`, { method: "POST" });
  check("cart with a product restricted after carting cannot complete", comp.data?.type !== "order", `type=${comp.data?.type}`);
  const p3 = [["m_payment_id", s3.id], ["pf_payment_id", "1089299"], ["payment_status", "COMPLETE"], ["item_name", "BUKHOSI order"], ["amount_gross", Number(t3).toFixed(2)], ["amount_fee", "-3.00"], ["amount_net", "97.00"], ["merchant_id", process.env.MERCHANT_ID ?? "10000100"]];
  const rr = await postItn(itn(p3));
  const st3 = (await j(`/store/payfast/status?cart_id=${c3.id}`)).data.order_id;
  check("paid-but-restricted: acknowledged (no retry loop) and no order created", rr.status === 200 && !st3, `status=${rr.status} order=${st3}`);
  await j(`/admin/products/${pid}`, { method: "POST", token: admin, body: { status: "published", metadata: { compliance_status: "pending_review" } } });
}

fake.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
