import { getRequestOrigin } from "@lib/util/site"
import { NextResponse } from "next/server"

/** The shopper cancelled at PayFast: back to the payment step, cart intact. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ countryCode: string }> }
) {
  const { countryCode } = await params
  return NextResponse.redirect(
    `${getRequestOrigin(request)}/${countryCode}/checkout?step=payment`,
    { status: 303, headers: { "Cache-Control": "no-store" } }
  )
}
