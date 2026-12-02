/**
 * Product compliance gate (docs: .claude/rules/product-compliance.md).
 * Fail closed: a product is orderable only when metadata.compliance_status is
 * "approved". "pending_review" is also accepted when the payment gateway is in
 * sandbox mode so checkout can be tested; never in live mode.
 */
export type ComplianceStatus = "approved" | "pending_review" | "restricted";

export function isOrderable(
  metadata: Record<string, unknown> | null | undefined,
  mode: "sandbox" | "live" | "none" = "none"
): boolean {
  const status = metadata?.compliance_status;
  if (status === "approved") return true;
  return status === "pending_review" && mode === "sandbox";
}

export const gateMode = (): "sandbox" | "live" | "none" => {
  const m = process.env.PAYFAST_MODE;
  return m === "sandbox" || m === "live" ? m : "none";
};

/** Throws the error shown to the shopper and logged by the workflow. */
export function assertAllOrderable(
  products: { title?: string | null; status?: string | null; metadata?: Record<string, unknown> | null }[],
  mode = gateMode()
) {
  const blocked = products.filter((p) => p.status !== "published" || !isOrderable(p.metadata, mode));
  if (blocked.length) {
    throw new Error(
      `Not available to order: ${blocked.map((p) => p.title ?? "item").join(", ")}`
    );
  }
}
