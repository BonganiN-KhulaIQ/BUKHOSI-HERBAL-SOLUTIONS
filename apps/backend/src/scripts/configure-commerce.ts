import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createShippingOptionsWorkflow, updateRegionsWorkflow } from "@medusajs/medusa/core-flows";

/**
 * Phase 5 commerce configuration (safe to re-run):
 *  - South Africa region pays through PayFast only
 *  - "Collection" shipping option, free, collect from the owner's address
 * Local delivery (Matsulu and Mbombela) is NOT created: the owner has not
 * given a delivery fee yet.
 */
export default async function configureCommerce({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);

  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "name"] });
  const region = regions.find((r: any) => r.name === "South Africa");
  if (!region) throw new Error("Run db:migrate first (base store seed)");

  const { data: providers } = await query.graph({ entity: "payment_provider", fields: ["id"] });
  if (!providers.some((p: any) => p.id === "pp_payfast_payfast")) {
    throw new Error("PayFast provider not registered: set PAYFAST_MERCHANT_ID and PAYFAST_MERCHANT_KEY");
  }
  await updateRegionsWorkflow(container).run({
    input: { selector: { id: region.id }, update: { payment_providers: ["pp_payfast_payfast"] } },
  });
  logger.info("Region South Africa now uses PayFast only.");

  const { data: existing } = await query.graph({ entity: "shipping_option", fields: ["id", "name"] });
  if (existing.some((o: any) => o.name === "Collection")) return logger.info("Collection option exists.");

  const { data: zones } = await query.graph({ entity: "service_zone", fields: ["id", "name"] });
  const zone = zones.find((z: any) => z.name === "South Africa");
  const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] });
  if (!zone || !profiles[0]) throw new Error("Missing service zone or shipping profile");

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Collection",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: zone.id,
        shipping_profile_id: profiles[0].id,
        type: {
          label: "Collection",
          description: "Collect from Stand no 7199, Ext 4, Matsulu. Free.",
          code: "collection",
        },
        prices: [
          { currency_code: "zar", amount: 0 },
          { region_id: region.id, amount: 0 },
        ],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  });
  logger.info("Created Collection shipping option (free).");
}
