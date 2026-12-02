import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";

/** The storefront polls this after PayFast redirects the shopper back. */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const cartId = String(req.query.cart_id ?? "");
  if (!cartId) return void res.status(400).json({ message: "cart_id required" });
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({ entity: "order_cart", fields: ["order_id"], filters: { cart_id: cartId } });
  res.json({ order_id: data[0]?.order_id ?? null });
}
