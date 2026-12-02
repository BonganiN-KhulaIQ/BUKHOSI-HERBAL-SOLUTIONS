import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import {
  batchLinkProductsToCollectionWorkflow,
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  uploadFilesWorkflow,
} from "@medusajs/medusa/core-flows";
import { readFileSync } from "fs";
import { join } from "path";
import { CATALOG, CATEGORIES } from "../data/catalog";

/**
 * Loads the owner-supplied catalog. Safe to re-run (skips existing handles).
 * Run: pnpm exec medusa exec ./src/scripts/seed-catalog.ts
 * Stock is NOT invented: products have zero stock unless SEED_DEV_STOCK=<n>
 * is set, which is refused when NODE_ENV=production.
 */
export default async function seedCatalog({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const devStock = Number(process.env.SEED_DEV_STOCK ?? 0);
  if (devStock > 0 && process.env.NODE_ENV === "production") {
    throw new Error("SEED_DEV_STOCK must not be used in production");
  }

  const { data: channels } = await query.graph({ entity: "sales_channel", fields: ["id"] });
  const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] });
  const { data: locations } = await query.graph({ entity: "stock_location", fields: ["id"] });
  if (!channels[0] || !profiles[0]) throw new Error("Run db:migrate first (base store seed)");

  const { data: existingCats } = await query.graph({ entity: "product_category", fields: ["id", "name"] });
  const missingCats = CATEGORIES.filter((n) => !existingCats.some((c) => c.name === n));
  if (missingCats.length) {
    await createProductCategoriesWorkflow(container).run({
      input: { product_categories: missingCats.map((name) => ({ name, is_active: true })) },
    });
  }
  const { data: cats } = await query.graph({ entity: "product_category", fields: ["id", "name"] });

  const { data: existing } = await query.graph({ entity: "product", fields: ["handle"] });
  const have = new Set(existing.map((p) => p.handle));
  const todo = CATALOG.filter((p) => !have.has(p.handle));
  if (!todo.length) {
    logger.info("Catalog already loaded.");
    return await ensureCollection(container, query, logger);
  }

  const files = todo
    .filter((p) => p.image)
    .map((p) => ({
      filename: p.image!,
      mimeType: "image/jpeg",
      content: readFileSync(join(process.cwd(), "assets", "catalog", p.image!)).toString("base64"),
      access: "public" as const,
    }));
  const { result: uploaded } = files.length
    ? await uploadFilesWorkflow(container).run({ input: { files } })
    : { result: [] as { url: string }[] };
  const urlByIndex = new Map<string, string>();
  todo.filter((p) => p.image).forEach((p, i) => urlByIndex.set(p.handle, uploaded[i].url));

  await createProductsWorkflow(container).run({
    input: {
      products: todo.map((p) => ({
        title: p.title,
        handle: p.handle,
        description: p.description,
        status: p.status as any,
        category_ids: [cats.find((c) => c.name === p.category)!.id],
        shipping_profile_id: profiles[0].id,
        sales_channels: [{ id: channels[0].id }],
        thumbnail: urlByIndex.get(p.handle),
        images: urlByIndex.has(p.handle) ? [{ url: urlByIndex.get(p.handle)! }] : [],
        metadata: { compliance_status: "pending_review", source: "owner catalog 2026-12-02" },
        options: [{ title: "Size", values: [p.size] }],
        variants: [
          {
            title: p.size,
            sku: `BUK-${p.handle.toUpperCase()}`,
            manage_inventory: true,
            options: { Size: p.size },
            prices: [{ currency_code: "zar", amount: p.priceZar }],
          },
        ],
      })),
    },
  });
  logger.info(`Created ${todo.length} products.`);
  await ensureCollection(container, query, logger);

  if (devStock > 0 && locations[0]) {
    const { data: items } = await query.graph({ entity: "inventory_item", fields: ["id"] });
    await createInventoryLevelsWorkflow(container).run({
      input: {
        inventory_levels: items.map((i) => ({
          location_id: locations[0].id,
          inventory_item_id: i.id,
          stocked_quantity: devStock,
        })),
      },
    });
    logger.info(`DEV ONLY: set stock to ${devStock} per product.`);
  }
}

/** "Our Range" collection feeds the storefront home page. */
async function ensureCollection(container: any, query: any, logger: any) {
  let { data: cols } = await query.graph({ entity: "product_collection", fields: ["id", "handle"] });
  let col = cols.find((c: any) => c.handle === "our-range");
  if (!col) {
    const { result } = await createCollectionsWorkflow(container).run({
      input: { collections: [{ title: "Our Range", handle: "our-range" }] },
    });
    col = result[0];
  }
  const { data: prods } = await query.graph({
    entity: "product",
    fields: ["id", "collection_id"],
    filters: { status: "published" },
  });
  const add = prods.filter((p: any) => p.collection_id !== col.id).map((p: any) => p.id);
  if (add.length) {
    await batchLinkProductsToCollectionWorkflow(container).run({ input: { id: col.id, add } });
    logger.info(`Linked ${add.length} products to "Our Range".`);
  }
}
