"use client"

import { HttpTypes } from "@medusajs/types"
import { Button } from "@modules/common/components/ui"
import { useState } from "react"

type PayfastForm = { action: string; fields: [string, string][] }

/**
 * PayFast is a redirect gateway: the shopper is sent to PayFast with a form
 * signed by the backend. The order is created by the backend only after
 * PayFast's verified server notification, never by this button or the return.
 */
const PayfastPaymentButton = ({
  session,
  notReady,
  "data-testid": dataTestId,
}: {
  session?: HttpTypes.StorePaymentSession
  notReady: boolean
  "data-testid"?: string
}) => {
  const [submitting, setSubmitting] = useState(false)
  const form = session?.data?.payfast_form as PayfastForm | undefined

  if (!form) {
    return <Button disabled>Payment is not ready</Button>
  }

  return (
    <form
      method="post"
      action={form.action}
      onSubmit={() => setSubmitting(true)}
    >
      {form.fields.map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button
        type="submit"
        size="large"
        disabled={notReady}
        isLoading={submitting}
        data-testid={dataTestId}
      >
        Pay with PayFast
      </Button>
    </form>
  )
}

export default PayfastPaymentButton
