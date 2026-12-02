// LOCAL TESTING ONLY: lets repeated e2e runs keep buying the same products by
// setting stock to reserved + 3 for every inventory item. Never run against a live store.
const API = process.env.API ?? "http://localhost:9000";
if (/payfast\.co\.za|https:\/\/(?!localhost)/.test(API)) throw new Error("refusing: not a local backend");
const t = await (await fetch(API + "/auth/user/emailpass", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PW }) })).json();
const h = { authorization: `Bearer ${t.token}`, "content-type": "application/json" };
const items = (await (await fetch(API + "/admin/inventory-items?limit=100&fields=id,reserved_quantity,location_levels.location_id", { headers: h })).json()).inventory_items;
for (const i of items) {
  for (const l of i.location_levels ?? []) {
    await fetch(`${API}/admin/inventory-items/${i.id}/location-levels/${l.location_id}`, { method: "POST", headers: h, body: JSON.stringify({ stocked_quantity: (i.reserved_quantity ?? 0) + 3 }) });
  }
}
console.log(`topped up ${items.length} items`);
