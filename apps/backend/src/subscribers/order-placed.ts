import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { customerOrderEmail, ownerOrderEmail } from "../lib/order-email";

/**
 * Sends the order confirmation to the customer and a "new order" note to the
 * owner. Email problems are logged and never block or undo the order.
 */
export default async function orderPlaced({ event, container }: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  try {
    const query = container.resolve(ContainerRegistrationKeys.QUERY);
    const { data } = await query.graph({
      entity: "order",
      fields: [
        "id", "display_id", "email", "total", "shipping_total",
        "items.title", "items.product_title", "items.quantity", "items.unit_price",
        "shipping_address.first_name", "shipping_address.last_name", "shipping_address.address_1",
        "shipping_address.city", "shipping_address.postal_code", "shipping_address.phone",
        "shipping_methods.name",
      ],
      filters: { id: event.data.id },
    });
    const order = data[0] as any;
    if (!order) return;
    const notifications = container.resolve(Modules.NOTIFICATION);
    const send = (to: string, tpl: string, e: { subject: string; text: string; html: string }) =>
      notifications.createNotifications({ to, channel: "email", template: tpl, data: { text: e.text }, content: { subject: e.subject, html: e.html } } as any);

    if (order.email) await send(order.email, "order-placed", customerOrderEmail(order));
    const owner = process.env.OWNER_NOTIFY_EMAIL;
    if (owner) await send(owner, "order-placed-owner", ownerOrderEmail(order));
  } catch (e: any) {
    logger.error(`order email failed for ${event.data.id}: ${e.message}`);
  }
}

export const config: SubscriberConfig = { event: "order.placed" };
