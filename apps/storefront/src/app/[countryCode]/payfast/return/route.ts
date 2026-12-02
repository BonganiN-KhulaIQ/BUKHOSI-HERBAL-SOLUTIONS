import { sdk } from "@lib/config"
import { getCartId, removeCartId } from "@lib/data/cookies"
import { getRequestOrigin } from "@lib/util/site"
import { NextResponse } from "next/server"

const NO_STORE = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * PayFast sends the shopper back here. Coming back proves nothing: the order
 * exists only once PayFast's verified notification reaches the backend. We
 * wait briefly for it, then show the confirmation or a "confirming" page.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ countryCode: string }> }
) {
  const { countryCode } = await params
  const origin = getRequestOrigin(request)
  const cartId = await getCartId()

  for (let i = 0; cartId && i < 10; i++) {
    const res = await sdk.client
      .fetch<{ order_id: string | null }>("/store/payfast/status", {
        query: { cart_id: cartId },
        cache: "no-store",
      })
      .catch(() => null)
    if (res?.order_id) {
      await removeCartId()
      return NextResponse.redirect(
        `${origin}/${countryCode}/order/${res.order_id}/confirmed`,
        { status: 303, headers: NO_STORE }
      )
    }
    await sleep(1500)
  }

  return NextResponse.redirect(`${origin}/${countryCode}/payfast/pending`, {
    status: 303,
    headers: NO_STORE,
  })
}
