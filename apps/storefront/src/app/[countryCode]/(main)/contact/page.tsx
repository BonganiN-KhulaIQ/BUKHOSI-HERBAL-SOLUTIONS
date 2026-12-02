import { Metadata } from "next"
import { BRAND } from "@lib/brand"
import { STORE_NAME } from "@lib/util/site"
import { PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Contact | BUKHOSI Herbal Solutions",
  description: `How to contact ${STORE_NAME}.`,
}

export default function ContactPage() {
  return (
    <PolicyPage title="Contact">
      <p>
        Questions about an order, delivery or a product? Contact {BRAND.name}{" "}
        and include your order number.
      </p>
      <ul className="flex flex-col gap-2">
        <li>
          WhatsApp: <a className="underline" href={BRAND.whatsappLink}>{BRAND.whatsappDisplay}</a>
        </li>
        <li>
          Phone: <a className="underline" href={BRAND.phoneLink}>{BRAND.phoneDisplay}</a>
        </li>
        <li>
          Email: <a className="underline" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
        </li>
      </ul>
      <address className="not-italic">
        {BRAND.addressLines.map((l) => (
          <div key={l}>{l}</div>
        ))}
      </address>
    </PolicyPage>
  )
}
