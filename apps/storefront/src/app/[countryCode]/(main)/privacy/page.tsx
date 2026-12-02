import { Metadata } from "next"
import { BRAND } from "@lib/brand"
import { STORE_NAME } from "@lib/util/site"
import { PlaceholderNotice, PolicyPage } from "@modules/policies/templates"

export const dynamic = "force-static"
export const revalidate = 60

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `How ${STORE_NAME} collects and uses personal data.`,
}

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy policy">
      <PlaceholderNotice />
      <p>
        {BRAND.name} is the responsible party for the personal information
        collected on this website. Questions about your information:{" "}
        {BRAND.email}.
      </p>
      <p>
        We collect what you provide at checkout, such as your name, email
        address, phone number and delivery address, to process and deliver your
        order. Payment card details are handled by our payment provider and are
        not stored by this store. Cookies are used to keep your cart and
        sign-in session.
      </p>
      <p>
        The full POPIA notice (Information Officer, retention periods, how to
        access or correct your information) will be added after legal review.
      </p>
    </PolicyPage>
  )
}
