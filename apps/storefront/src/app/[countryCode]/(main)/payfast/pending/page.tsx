import { Metadata } from "next"
import { BRAND } from "@lib/brand"
import { PolicyPage } from "@modules/policies/templates"

export const metadata: Metadata = {
  title: "Confirming your payment",
  robots: { index: false },
}

export default function PayfastPendingPage() {
  return (
    <PolicyPage title="We are confirming your payment">
      <p>
        PayFast has not yet confirmed your payment to us. This can take a few
        minutes. Your order will be created as soon as the payment is
        confirmed, and we will email you.
      </p>
      <p>
        If you do not hear from us, contact {BRAND.name} on WhatsApp{" "}
        {BRAND.whatsappDisplay} and quote the time you paid.
      </p>
    </PolicyPage>
  )
}
