import { pfEncode } from "../lib/signature";
import { createHash } from "crypto";
import { verifyItn } from "../lib/itn";
import PayfastProviderService, { toRand } from "../service";
import { makeProof } from "../lib/proof";

const md5 = (s: string) => createHash("md5").update(s).digest("hex");
const body = (gross: string) => {
  const pairs: [string, string][] = [["m_payment_id", "s1"], ["pf_payment_id", "1"], ["payment_status", "COMPLETE"], ["amount_gross", gross], ["merchant_id", "10000100"]];
  const sig = md5(pairs.map(([k, v]) => `${k}=${pfEncode(v)}`).join("&"));
  return new URLSearchParams([...pairs, ["signature", sig]]).toString();
};
const run = (gross: string, expected = "180.00") =>
  verifyItn({ rawBody: body(gross), merchantId: "10000100", mode: "sandbox", expected: { m_payment_id: "s1", amount: expected }, fetchImpl: (async () => new Response("VALID")) as any });

describe("amount handling", () => {
  it.each(["180.001", "180.004", "1e2", "0x10", "-180.00", " 180.00", "180,00", "180.", ".5", "", "NaN", "Infinity", "179.99", "180.01"])(
    "rejects gross %p against 180.00", async (g) => {
      expect((await run(g)).ok).toBe(false);
    });
  it.each(["180.00", "180.0", "180"])("accepts %p against 180.00", async (g) => {
    expect((await run(g)).ok).toBe(true);
  });
  it("toRand rounds to two decimals and handles BigNumber-like objects", () => {
    expect(toRand(180)).toBe("180.00");
    expect(toRand("180.5")).toBe("180.50");
    expect(toRand({ toString: () => "99.9" })).toBe("99.90");
    expect(toRand(0.1 + 0.2)).toBe("0.30");
  });
  it.each([0, -1, NaN, "abc", null, undefined])("toRand rejects %p", (v) => {
    expect(() => toRand(v as any)).toThrow();
  });
  it("authorize stays pending when the recorded amount no longer matches the proof", async () => {
    const svc = new PayfastProviderService({}, { merchantId: "1", merchantKey: "k", mode: "sandbox", storefrontUrl: "http://s", backendUrl: "http://b", recordSecret: "s3cret" } as any);
    const data = { m_payment_id: "s", amount: "200.00", payfast_verification: { status: "COMPLETE", pf_payment_id: "1", amount_gross: "180.00", verified_at: "x", proof: makeProof("s3cret", "s", "1", "180.00") } };
    expect((await svc.authorizePayment({ data })).status).toBe("pending");
  });
});
