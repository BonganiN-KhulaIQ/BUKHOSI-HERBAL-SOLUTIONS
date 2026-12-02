import { NextResponse } from "next/server"

/**
 * Disabled. This was starter code for Stripe/Adyen redirects and let a query
 * string set the visitor's cart cookie (cart fixation, Phase 8 SEC-03).
 * Payments here go through PayFast: see the payfast return/cancel routes.
 */
export async function GET() {
  return new NextResponse("Not found", { status: 404 })
}
