import { paramString, parseBody, verifySignature } from "./signature";

export type ItnCheckInput = {
  rawBody: string;
  passphrase?: string;
  merchantId: string;
  mode: "sandbox" | "live";
  /** What we recorded for the payment session this notification claims to pay. */
  expected: { m_payment_id: string; amount: string };
  fetchImpl?: typeof fetch;
  /** Sandbox only: point the server confirmation at a local fake for tests. Ignored in live mode. */
  validateUrlOverride?: string;
};

export type ItnResult =
  | { ok: true; payment_status: string; pf_payment_id: string; amount_gross: string }
  | { ok: false; reason: string };

export const hostFor = (mode: "sandbox" | "live") =>
  mode === "live" ? "https://www.payfast.co.za" : "https://sandbox.payfast.co.za";

const cents = (v: string) => Math.round(Number(v) * 100);

/**
 * PayFast notification checks, in order: signature, merchant, our own record
 * (payment id and amount), then PayFast's server-side confirmation. A payment
 * may only be treated as paid when this returns ok with status COMPLETE.
 */
export async function verifyItn(input: ItnCheckInput): Promise<ItnResult> {
  const pairs = parseBody(input.rawBody);
  const get = (k: string) => pairs.find(([key]) => key === k)?.[1] ?? "";

  if (!verifySignature(pairs, input.passphrase)) return { ok: false, reason: "bad_signature" };
  if (get("merchant_id") !== input.merchantId) return { ok: false, reason: "merchant_mismatch" };
  if (get("m_payment_id") !== input.expected.m_payment_id) return { ok: false, reason: "payment_id_mismatch" };

  const gross = get("amount_gross");
  if (!gross || !Number.isFinite(Number(gross)) || cents(gross) !== cents(input.expected.amount)) {
    return { ok: false, reason: "amount_mismatch" };
  }

  const doFetch = input.fetchImpl ?? fetch;
  try {
    const url = input.mode === "sandbox" && input.validateUrlOverride && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(input.validateUrlOverride) ? input.validateUrlOverride : `${hostFor(input.mode)}/eng/query/validate`;
    const res = await doFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: paramString(pairs, true),
      signal: AbortSignal.timeout(5000),
    });
    const text = (await res.text()).trim();
    if (text !== "VALID") return { ok: false, reason: "server_confirmation_failed" };
  } catch {
    return { ok: false, reason: "server_confirmation_unreachable" };
  }

  return {
    ok: true,
    payment_status: get("payment_status"),
    pf_payment_id: get("pf_payment_id"),
    amount_gross: gross,
  };
}
