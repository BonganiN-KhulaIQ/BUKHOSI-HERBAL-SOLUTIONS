import { createHmac, timingSafeEqual } from "crypto";

/**
 * Server-side proof that a verification record was written by our notification
 * route. Customers can send arbitrary `data` when they create a payment
 * session, so a bare flag in the session data proves nothing; the proof can
 * only be made with a server secret.
 */
export const makeProof = (secret: string, mPaymentId: string, pfPaymentId: string, amountGross: string) =>
  createHmac("sha256", secret).update(`${mPaymentId}|${pfPaymentId}|${amountGross}|COMPLETE`).digest("hex");

export const checkProof = (secret: string, mPaymentId: string, pfPaymentId: string, amountGross: string, proof: unknown) => {
  if (!secret || typeof proof !== "string") return false;
  const a = Buffer.from(makeProof(secret, mPaymentId, pfPaymentId, amountGross));
  const b = Buffer.from(proof);
  return a.length === b.length && timingSafeEqual(a, b);
};
