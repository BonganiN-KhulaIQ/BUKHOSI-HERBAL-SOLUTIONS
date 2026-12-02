import { Metadata } from "next"

import { BRAND } from "@lib/brand"
import { BUSINESS_DETAILS } from "@lib/business-details"
import { PolicyPage } from "@modules/policies/templates"

export const metadata: Metadata = {
  title: "Return policy",
  description: "How to return items and get a refund.",
}

export default function ReturnsPage() {
  const paragraphs = BUSINESS_DETAILS.returnPolicyParagraphs
  return (
    <PolicyPage title="Return policy">
      {paragraphs.length ? (
        paragraphs.map((p, i) => <p key={i}>{p}</p>)
      ) : (
        <p>
          Our return policy will be published here soon. If you have a problem with an order, please
          WhatsApp {BRAND.whatsappDisplay} or call {BRAND.phoneDisplay} and we will help.
        </p>
      )}
    </PolicyPage>
  )
}
