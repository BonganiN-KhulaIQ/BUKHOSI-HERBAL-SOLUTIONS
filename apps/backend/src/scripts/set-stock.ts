import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createInventoryLevelsWorkflow, updateInventoryLevelsWorkflow } from "@medusajs/medusa/core-flows";

/**
 * Owner-stated stock (2 December 2026): 1 of each published catalog product
 * until the owner supplies real quantities. Safe to re-run; changing the
 * number in the admin afterwards is expected. Run with STOCK_RESET=1 to put
 * every published product back to the number below.
 * Run: pnpm exec medusa exec ./src/scripts/set-stock.ts
 */
export const OWNER_STOCK_PER_PRODUCT = 1;

export default async function setStock({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const reset = process.env.STOCK_RESET === "1";

  const { data: locations } = await query.graph({ entity: "stock_location", fields: ["id"] });
  if (!locations[0]) throw new Error("No stock location: run db:migrate first");
  const locationId = locations[0].id;

  const { data: products } = await query.graph({
    entity: "product",
    fields: ["title", "variants.inventory_items.inventory_item_id"],
    filters: { status: "published" },
  });
  const itemIds = [...new Set(products.flatMap((p: any) => p.variants.flatMap((v: any) => v.inventory_items.map((i: any) => i.inventory_item_id))))] as string[];
  const { data: levels } = await query.graph({
    entity: "inventory_level",
    fields: ["inventory_item_id", "location_id", "stocked_quantity"],
    filters: { inventory_item_id: itemIds, location_id: locationId },
  });
  const have = new Map(levels.map((l: any) => [l.inventory_item_id, l]));

  const toCreate = itemIds.filter((id) => !have.has(id));
  const toReset = reset ? itemIds.filter((id) => have.has(id) && have.get(id).stocked_quantity !== OWNER_STOCK_PER_PRODUCT) : [];
  if (toCreate.length) {
    await createInventoryLevelsWorkflow(container).run({
      input: { inventory_levels: toCreate.map((id) => ({ location_id: locationId, inventory_item_id: id, stocked_quantity: OWNER_STOCK_PER_PRODUCT })) },
    });
  }
  if (toReset.length) {
    await updateInventoryLevelsWorkflow(container).run({
      input: { updates: toReset.map((id) => ({ location_id: locationId, inventory_item_id: id, stocked_quantity: OWNER_STOCK_PER_PRODUCT })) },
    });
  }
  logger.info(`Stock: created ${toCreate.length}, reset ${toReset.length}, left alone ${itemIds.length - toCreate.length - toReset.length} (of ${itemIds.length} published items).`);
}
