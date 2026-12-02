import { ExecArgs } from "@medusajs/framework/types";
import { ContainerRegistrationKeys } from "@medusajs/framework/utils";
import { createServiceZonesWorkflow, createShippingOptionsWorkflow, updateRegionsWorkflow } from "@medusajs/medusa/core-flows";

/**
 * Phase 5 commerce configuration (safe to re-run):
 *  - South Africa region pays through PayFast only
 *  - "Collection" shipping option, free, collect from the owner's address
 *  - "Local delivery" at R15 flat, offered only when the delivery address city
 *    is Matsulu or Mbombela (Nelspruit is accepted as the old name of Mbombela).
 *    Fee confirmed by the owner on 2 December 2026. No courier shipping.
 */
export const LOCAL_DELIVERY_FEE_ZAR = 15;
const DELIVERY_CITIES = ["Matsulu", "Mbombela", "Nelspruit"];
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
  const { data: zones } = await query.graph({ entity: "service_zone", fields: ["id", "name", "fulfillment_set_id"] });
  const zone = zones.find((z: any) => z.name === "South Africa");
  const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] });
  if (!zone || !profiles[0]) throw new Error("Missing service zone or shipping profile");

  const rules = [
    { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
    { attribute: "is_return", value: "false", operator: "eq" as const },
  ];

  if (!existing.some((o: any) => o.name === "Collection")) {
    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: "Collection",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: zone.id,
          shipping_profile_id: profiles[0].id,
          type: { label: "Collection", description: "Collect from Stand no 7199, Ext 4, Matsulu. Free.", code: "collection" },
          prices: [{ currency_code: "zar", amount: 0 }, { region_id: region.id, amount: 0 }],
          rules,
        },
      ],
    });
    logger.info("Created Collection shipping option (free).");
  }

  if (!existing.some((o: any) => o.name === "Local delivery")) {
    let local: { id: string } | undefined = zones.find((z: any) => z.name === "Local delivery area");
    if (!local) {
      const { result } = await createServiceZonesWorkflow(container).run({
        input: {
          data: [
            {
              name: "Local delivery area",
              fulfillment_set_id: zone.fulfillment_set_id,
              geo_zones: DELIVERY_CITIES.map((city) => ({ type: "city" as const, country_code: "za", province_code: "za-mp", city })),
            },
          ],
        },
      });
      local = { id: result[0].id };
    }
    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: "Local delivery",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: local!.id,
          shipping_profile_id: profiles[0].id,
          type: { label: "Local delivery", description: "Delivery in Matsulu and Mbombela. R15.", code: "local-delivery" },
          prices: [{ currency_code: "zar", amount: LOCAL_DELIVERY_FEE_ZAR }, { region_id: region.id, amount: LOCAL_DELIVERY_FEE_ZAR }],
          rules,
        },
      ],
    });
    logger.info("Created Local delivery shipping option (R15, Matsulu and Mbombela).");
  }
}
