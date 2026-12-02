import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { parseRange, summarise } from "../../../lib/sales-summary";

/** GET /admin/sales-summary?from=YYYY-MM-DD&to=YYYY-MM-DD (admin users only). */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  let range;
  try {
    range = parseRange(req.query.from, req.query.to);
  } catch (e: any) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, e.message);
  }
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data: orders } = await query.graph({
    entity: "order",
    fields: [
      "id", "display_id", "created_at", "total", "status", "payment_collections.status",
      "items.product_title", "items.title", "items.quantity", "items.unit_price", "items.total",
      "shipping_methods.name",
    ],
    filters: { created_at: { $gte: range.from, $lte: range.to } } as any,
    pagination: { take: 5000, order: { created_at: "ASC" } } as any,
  });
  res.json({ summary: summarise(orders as any, range.from, range.to), currency_code: "zar" });
}
