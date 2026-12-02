import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import {
  addToCartWorkflow,
  completeCartWorkflow,
  updateLineItemInCartWorkflow,
} from "@medusajs/medusa/core-flows";
import { MedusaError } from "@medusajs/framework/utils";
import { assertAllOrderable } from "../../lib/compliance";

async function productsFor(container: any, filter: { variantIds?: string[]; cartId?: string }) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  if (filter.cartId) {
    const { data } = await query.graph({
      entity: "cart",
      fields: ["items.variant.product.title", "items.variant.product.status", "items.variant.product.metadata"],
      filters: { id: filter.cartId },
    });
    const items = data[0]?.items ?? [];
    const products = items.map((i: any) => i.variant?.product).filter(Boolean);
    if (products.length !== items.length) throw new Error("A cart item has no product record; refusing to proceed");
    return products;
  }
  const { data } = await query.graph({
    entity: "variant",
    fields: ["product.title", "product.status", "product.metadata"],
    filters: { id: filter.variantIds ?? [] },
  });
  const products = data.map((v: any) => v.product).filter(Boolean);
  if (products.length !== (filter.variantIds ?? []).length) throw new Error("A variant has no product record; refusing to proceed");
  return products;
}

function guard(fn: () => Promise<void>) {
  return fn().catch((e) => {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, e.message);
  });
}

addToCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  const ids = (input.items ?? []).map((i: any) => i.variant_id).filter(Boolean);
  await guard(async () => assertAllOrderable(await productsFor(container, { variantIds: ids })));
});

updateLineItemInCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  await guard(async () => assertAllOrderable(await productsFor(container, { cartId: (input as any).cart_id })));
});

completeCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  await guard(async () => assertAllOrderable(await productsFor(container, { cartId: (input as any).id })));
});
