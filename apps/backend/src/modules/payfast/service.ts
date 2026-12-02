import { AbstractPaymentProvider, MedusaError } from "@medusajs/framework/utils";
import type {
  AuthorizePaymentInput, AuthorizePaymentOutput, CancelPaymentInput, CancelPaymentOutput,
  CapturePaymentInput, CapturePaymentOutput, DeletePaymentInput, DeletePaymentOutput,
  GetPaymentStatusInput, GetPaymentStatusOutput, InitiatePaymentInput, InitiatePaymentOutput,
  ProviderWebhookPayload, RefundPaymentInput, RefundPaymentOutput, RetrievePaymentInput,
  RetrievePaymentOutput, UpdatePaymentInput, UpdatePaymentOutput, WebhookActionResult,
} from "@medusajs/framework/types";
import { randomUUID } from "crypto";
import { hostFor } from "./lib/itn";
import { checkProof } from "./lib/proof";
import { signRequest, type Pair } from "./lib/signature";

export type PayfastOptions = {
  merchantId: string;
  merchantKey: string;
  passphrase?: string;
  mode: "sandbox" | "live";
  /** Public storefront origin, e.g. https://shop.example.co.za */
  storefrontUrl: string;
  /** Public backend origin that PayFast can reach for the notification */
  backendUrl: string;
  /** Secret used to prove a verification record came from our notification route */
  recordSecret: string;
};

/** What the verified notification route writes into the session data. */
export type PayfastVerification = {
  status: string;
  pf_payment_id: string;
  amount_gross: string;
  verified_at: string;
  proof: string;
};

export const toRand = (amount: unknown): string => {
  const n = Number((amount as { toString(): string })?.toString?.() ?? amount);
  if (!Number.isFinite(n) || n <= 0) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid payment amount");
  }
  return n.toFixed(2);
};

/**
 * PayFast is a redirect gateway. This provider only prepares the signed form
 * and reports "captured" once the notification route has written a verified
 * COMPLETE record whose amount equals the session amount. Customers cannot
 * write that record: initiatePayment ignores client-supplied data.
 */
export default class PayfastProviderService extends AbstractPaymentProvider<PayfastOptions> {
  static identifier = "payfast";

  protected options_: PayfastOptions;

  static validateOptions(o: Record<string, unknown>) {
    for (const k of ["merchantId", "merchantKey", "storefrontUrl", "backendUrl", "recordSecret"]) {
      if (!o[k]) throw new MedusaError(MedusaError.Types.INVALID_DATA, `PayFast option ${k} is required`);
    }
    if (o.mode !== "sandbox" && o.mode !== "live") {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "PayFast mode must be sandbox or live");
    }
    if (o.mode === "live" && !o.passphrase) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "PayFast passphrase is required in live mode");
    }
  }

  constructor(cradle: Record<string, unknown>, options: PayfastOptions) {
    super(cradle, options);
    this.options_ = options;
  }

  private form(mPaymentId: string, amount: string) {
    const o = this.options_;
    const fields: Pair[] = [
      ["merchant_id", o.merchantId],
      ["merchant_key", o.merchantKey],
      ["return_url", `${o.storefrontUrl.replace(/\/$/, "")}/payfast/return`],
      ["cancel_url", `${o.storefrontUrl.replace(/\/$/, "")}/payfast/cancel`],
      ["notify_url", `${o.backendUrl.replace(/\/$/, "")}/hooks/payfast`],
      ["m_payment_id", mPaymentId],
      ["amount", amount],
      ["item_name", "BUKHOSI order"],
    ];
    const signature = signRequest(fields, o.passphrase);
    return {
      action: `${hostFor(o.mode)}/eng/process`,
      fields: [...fields, ["signature", signature]] as Pair[],
    };
  }

  private isVerified(data: Record<string, any> | undefined): boolean {
    const v = data?.payfast_verification as PayfastVerification | undefined;
    return (
      !!v &&
      v.status === "COMPLETE" &&
      !!data?.amount &&
      Number(v.amount_gross) === Number(data.amount) &&
      checkProof(this.options_.recordSecret, String(data.m_payment_id), String(v.pf_payment_id), String(v.amount_gross), v.proof)
    );
  }

  async initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentOutput> {
    if (String(input.currency_code).toLowerCase() !== "zar") {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "PayFast only supports ZAR");
    }
    const amount = toRand(input.amount);
    const id = input.context?.idempotency_key ?? randomUUID();
    // Client-supplied input.data is deliberately ignored.
    return {
      id,
      status: "pending",
      data: { m_payment_id: id, amount, currency_code: "zar", payfast_form: this.form(id, amount), payfast_verification: null },
    };
  }

  async updatePayment(input: UpdatePaymentInput): Promise<UpdatePaymentOutput> {
    const data = (input.data ?? {}) as Record<string, any>;
    // A verified payment stays valid only while the cart total is unchanged.
    if (this.isVerified(data) && toRand(input.amount) === String(data.amount)) return { data, status: "captured" };
    const id = data.m_payment_id ?? input.context?.idempotency_key ?? randomUUID();
    const amount = toRand(input.amount);
    return {
      status: "pending",
      data: { m_payment_id: id, amount, currency_code: "zar", payfast_form: this.form(id, amount), payfast_verification: null },
    };
  }

  async authorizePayment(input: AuthorizePaymentInput): Promise<AuthorizePaymentOutput> {
    const data = (input.data ?? {}) as Record<string, any>;
    return { status: this.isVerified(data) ? "captured" : "pending", data };
  }

  async capturePayment(input: CapturePaymentInput): Promise<CapturePaymentOutput> {
    return { data: input.data };
  }

  async getPaymentStatus(input: GetPaymentStatusInput): Promise<GetPaymentStatusOutput> {
    return { status: this.isVerified(input.data as any) ? "captured" : "pending", data: input.data };
  }

  async retrievePayment(input: RetrievePaymentInput): Promise<RetrievePaymentOutput> {
    return { data: input.data };
  }

  async cancelPayment(input: CancelPaymentInput): Promise<CancelPaymentOutput> {
    return { data: input.data };
  }

  async deletePayment(input: DeletePaymentInput): Promise<DeletePaymentOutput> {
    return { data: input.data };
  }

  async refundPayment(_input: RefundPaymentInput): Promise<RefundPaymentOutput> {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "PayFast refunds are made in the PayFast dashboard; they are not automated yet."
    );
  }

  /** Notifications are handled by POST /hooks/payfast, not by Medusa's generic route. */
  async getWebhookActionAndData(_p: ProviderWebhookPayload["payload"]): Promise<WebhookActionResult> {
    return { action: "not_supported" };
  }
}
