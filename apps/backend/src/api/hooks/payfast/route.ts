import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils";
import { processPaymentWorkflow } from "@medusajs/medusa/core-flows";
import { toRand } from "../../../modules/payfast/service";
import { payfastConfig } from "../../../lib/payfast-config";
import { verifyItn } from "../../../modules/payfast/lib/itn";
import { makeProof } from "../../../modules/payfast/lib/proof";
import { parseBody } from "../../../modules/payfast/lib/signature";

/**
 * PayFast ITN. A payment counts as paid only after: signature, merchant, our
 * recorded payment id and amount, and PayFast's own server confirmation all
 * pass. Safe to receive repeatedly (replays, retries, out-of-order).
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER);
  const cfg = payfastConfig();
  if (!cfg) return void res.status(404).send("not configured");

  const raw = Buffer.isBuffer(req.rawBody) ? req.rawBody.toString("utf8") : String(req.rawBody ?? "");
  const pairs = parseBody(raw);
  const get = (k: string) => pairs.find(([key]) => key === k)?.[1] ?? "";
  const mPaymentId = get("m_payment_id");
  const safeId = mPaymentId.replace(/[^\w-]/g, "").slice(0, 64);

  const paymentModule = req.scope.resolve(Modules.PAYMENT);
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY);

  const [session] = mPaymentId ? await paymentModule.listPaymentSessions({ id: [mPaymentId] }) : [];
  const data = (session?.data ?? {}) as Record<string, any>;
  if (!session || data.m_payment_id !== mPaymentId || !data.amount || toRand(session.amount as any) !== String(data.amount)) {
    logger.warn("payfast itn: unknown payment reference");
    return void res.status(400).send("unknown payment");
  }

  const result = await verifyItn({
    rawBody: raw,
    passphrase: cfg.passphrase,
    merchantId: cfg.merchantId,
    mode: cfg.mode,
    validateUrlOverride: process.env.PAYFAST_SANDBOX_VALIDATE_URL,
    expected: { m_payment_id: mPaymentId, amount: String(data.amount) },
  });
  if (!result.ok) {
    logger.warn(`payfast itn rejected for ${safeId}: ${result.reason}`);
    return void res.status(400).send("rejected");
  }

  // Only COMPLETE pays. PENDING / FAILED / CANCELLED are acknowledged and ignored.
  if (result.payment_status !== "COMPLETE") {
    logger.info(`payfast itn ${safeId}: status ${result.payment_status} (not paid)`);
    return void res.sendStatus(200);
  }

  const locking = req.scope.resolve(Modules.LOCKING);
  // One ITN per payment session at a time: stops parallel retries from both
  // passing the "no order yet" check and double-capturing.
  let status = 200;
  let message = "OK";
  await locking.execute(`payfast-itn:${session.id}`, async () => {
    const { data: links } = await query.graph({
      entity: "cart_payment_collection",
      fields: ["cart_id"],
      filters: { payment_collection_id: session.payment_collection_id },
    });
    const cartId = links[0]?.cart_id;
    if (cartId) {
      const { data: orders } = await query.graph({ entity: "order_cart", fields: ["order_id"], filters: { cart_id: cartId } });
      if (orders.length) return; // already processed: idempotent
    }
    try {
      await paymentModule.updatePaymentSession({
        id: session.id,
        amount: session.amount as any,
        currency_code: session.currency_code,
        data: {
          ...data,
          payfast_verification: {
            status: "COMPLETE",
            pf_payment_id: result.pf_payment_id,
            amount_gross: result.amount_gross,
            verified_at: new Date().toISOString(),
            proof: makeProof(cfg.recordSecret, mPaymentId, result.pf_payment_id, result.amount_gross),
          },
        },
      });
      await processPaymentWorkflow(req.scope).run({
        input: { action: "captured", data: { session_id: session.id, amount: Number(data.amount) } } as any,
      });
    } catch (e: any) {
      if (e?.type === "not_allowed") {
        // Paid, but a product was restricted after carting. Retrying can never
        // succeed, so stop PayFast retries and flag for a manual refund.
        logger.error(`payfast itn ${safeId}: PAID BUT CANNOT FULFIL (compliance). Manual refund required. cart=${cartId} pf_payment_id=${result.pf_payment_id}`);
        return;
      }
      logger.error(`payfast itn ${safeId}: verified payment but order creation failed: ${e.message}`);
      status = 500;
      message = "retry";
    }
  });
  res.status(status).send(message);
}
