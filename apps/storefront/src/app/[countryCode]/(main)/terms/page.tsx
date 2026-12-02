import { Metadata } from "next"
import { BRAND } from "@lib/brand"
import { STORE_NAME } from "@lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Terms of service",
  description: `Terms that apply to purchases from ${STORE_NAME}.`,
}

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of service">
      <PlaceholderNotice />
      <p>
        These terms apply to purchases from {BRAND.name}, {BRAND.addressLines.join(", ")}.
        Contact: {BRAND.email}, WhatsApp {BRAND.whatsappDisplay}.
      </p>
      <p>
        Prices are shown in South African rand (ZAR). Prices, availability and
        delivery options are shown on the product pages and at checkout.
        Delivery and returns terms are on the shipping and returns pages.
      </p>
      <p>{BRAND.notice}</p>
    </PolicyPage>
  )
}
