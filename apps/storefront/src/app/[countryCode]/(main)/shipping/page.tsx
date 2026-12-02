import { Metadata } from "next"

import { BRAND } from "@lib/brand"
import { PolicyPage } from "@modules/policies/templates"

export const metadata: Metadata = {
  title: "Collection and local delivery",
  description: "Collect your order or choose local delivery in Matsulu and Mbombela.",
}

export default function ShippingPage() {
  return (
    <PolicyPage title="Collection and local delivery">
      <p>We do not use courier shipping. You can choose one of two options at checkout:</p>
      <ul className="list-disc pl-6">
        <li>
          <strong>Collection (free):</strong> collect your order from Stand no 7199, Ext 4, Matsulu.
        </li>
        <li>
          <strong>Local delivery (R15):</strong> available in Matsulu and Mbombela only. The option
          appears at checkout when your delivery address is in one of these areas.
        </li>
      </ul>
      <p className="text-ui-fg-subtle">
        Delivery and collection times are confirmed by our team after you order. Questions? WhatsApp{" "}
        {BRAND.whatsappDisplay} or call {BRAND.phoneDisplay}.
      </p>
    </PolicyPage>
  )
}
