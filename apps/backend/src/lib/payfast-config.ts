/** PayFast settings from env. Merchant id/key/passphrase live only in backend env vars. */
export function payfastConfig() {
  const e = process.env;
  if (!e.PAYFAST_MERCHANT_ID || !e.PAYFAST_MERCHANT_KEY) return null;
  return {
    merchantId: e.PAYFAST_MERCHANT_ID,
    merchantKey: e.PAYFAST_MERCHANT_KEY,
    passphrase: e.PAYFAST_PASSPHRASE || undefined,
    mode: (e.PAYFAST_MODE === "live" ? "live" : "sandbox") as "sandbox" | "live",
    storefrontUrl: e.STOREFRONT_URL || "http://localhost:8000",
    backendUrl: e.BACKEND_PUBLIC_URL || "http://localhost:9000",
    recordSecret: e.PAYFAST_RECORD_SECRET || e.JWT_SECRET || "",
  };
}
