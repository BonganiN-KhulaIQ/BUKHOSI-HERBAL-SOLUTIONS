import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils";
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows";

/** A product marked restricted cannot be published; the update is rolled back. */
updateProductsWorkflow.hooks.productsUpdated(async ({ products }, { container }) => {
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
});
