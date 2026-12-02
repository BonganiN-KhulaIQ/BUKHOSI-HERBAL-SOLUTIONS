import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { createProductsWorkflow, updateProductsWorkflow } from "@medusajs/medusa/core-flows";

/** A product marked restricted cannot be published; the update is rolled back. */
async function assertNotRestrictedAndPublished(products: { id: string }[], container: any) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: "product",
    fields: ["title", "status", "metadata"],
    filters: { id: products.map((p: any) => p.id) },
  });
  const bad = data.filter((p: any) => p.status === "published" && p.metadata?.compliance_status === "restricted");
  if (bad.length) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `Cannot publish restricted product(s): ${bad.map((p: any) => p.title).join(", ")}. Change the compliance status first.`
    );
  }
}

updateProductsWorkflow.hooks.productsUpdated(async ({ products }, { container }) => {
  await assertNotRestrictedAndPublished(products, container);
});

// Creating a product that is already published and restricted is blocked too.
createProductsWorkflow.hooks.productsCreated(async ({ products }, { container }) => {
  await assertNotRestrictedAndPublished(products, container);
});
