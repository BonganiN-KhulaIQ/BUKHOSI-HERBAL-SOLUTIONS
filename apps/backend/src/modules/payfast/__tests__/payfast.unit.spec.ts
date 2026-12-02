import { createHash } from "crypto";
import { verifyItn } from "../lib/itn";
import { pfEncode, signRequest, verifySignature, parseBody } from "../lib/signature";
import { makeProof } from "../lib/proof";
import PayfastProviderService, { toRand } from "../service";

const md5 = (s: string) => createHash("md5").update(s).digest("hex");
const PASS = "my pass&phrase";

const itnBody = (over: Record<string, string> = {}, pass = PASS) => {
  const base: [string, string][] = [
    ["m_payment_id", "sess_1"], ["pf_payment_id", "12345"], ["payment_status", "COMPLETE"],
    ["item_name", "BUKHOSI order"], ["item_description", ""], ["amount_gross", "180.00"],
    ["amount_fee", "-6.76"], ["amount_net", "173.24"], ["merchant_id", "10000100"],
  ];
  const pairs = base.map(([k, v]) => [k, over[k] ?? v] as [string, string]);
  const sig = md5(pairs.map(([k, v]) => `${k}=${pfEncode(v)}`).join("&") + `&passphrase=${pfEncode(pass)}`);
  return new URLSearchParams([...pairs, ["signature", over.signature ?? sig]]).toString();
};
const ok = async () => new Response("VALID");
const base = { passphrase: PASS, merchantId: "10000100", mode: "sandbox" as const, expected: { m_payment_id: "sess_1", amount: "180.00" } };

describe("signature", () => {
  it("encodes like PHP urlencode", () => {
    expect(pfEncode("a b&c!'()*~")).toBe("a+b%26c%21%27%28%29%2A%7E");
  });
  it("signs the request in given order, skipping empties, with passphrase", () => {
    const sig = signRequest([["merchant_id", "1"], ["name_first", ""], ["amount", "10.00"], ["item_name", "A b"]], "p");
    expect(sig).toBe(md5("merchant_id=1&amount=10.00&item_name=A+b&passphrase=p"));
  });
  it("verifies a notification and rejects tampering", () => {
    const pairs = parseBody(itnBody());
    expect(verifySignature(pairs, PASS)).toBe(true);
    expect(verifySignature(pairs, "wrong")).toBe(false);
    expect(verifySignature(parseBody(itnBody({ amount_gross: "1.00", signature: "x".repeat(32) })), PASS)).toBe(false);
  });
});

describe("verifyItn", () => {
  it("accepts a valid, confirmed notification", async () => {
    const r = await verifyItn({ ...base, rawBody: itnBody(), fetchImpl: ok as any });
    expect(r).toMatchObject({ ok: true, payment_status: "COMPLETE", pf_payment_id: "12345" });
  });
  it("rejects bad signature, wrong merchant, wrong payment id, wrong amount", async () => {
    const f = ok as any;
    expect(await verifyItn({ ...base, rawBody: itnBody({}, "other"), fetchImpl: f })).toEqual({ ok: false, reason: "bad_signature" });
    expect(await verifyItn({ ...base, rawBody: itnBody({ merchant_id: "999" }), fetchImpl: f })).toEqual({ ok: false, reason: "merchant_mismatch" });
    expect(await verifyItn({ ...base, rawBody: itnBody({ m_payment_id: "other" }), fetchImpl: f })).toEqual({ ok: false, reason: "payment_id_mismatch" });
    expect(await verifyItn({ ...base, rawBody: itnBody({ amount_gross: "17.00" }), fetchImpl: f })).toEqual({ ok: false, reason: "amount_mismatch" });
  });
  it("rejects when PayFast does not confirm or is unreachable", async () => {
    const invalid = async () => new Response("INVALID");
    const boom = async () => { throw new Error("net"); };
    expect(await verifyItn({ ...base, rawBody: itnBody(), fetchImpl: invalid as any })).toEqual({ ok: false, reason: "server_confirmation_failed" });
    expect(await verifyItn({ ...base, rawBody: itnBody(), fetchImpl: boom as any })).toEqual({ ok: false, reason: "server_confirmation_unreachable" });
  });
  it("posts to the sandbox host in sandbox mode and live host in live mode", async () => {
    const urls: string[] = [];
    const spy = async (u: string) => { urls.push(u); return new Response("VALID"); };
    await verifyItn({ ...base, rawBody: itnBody(), fetchImpl: spy as any });
    await verifyItn({ ...base, mode: "live", rawBody: itnBody(), fetchImpl: spy as any });
    expect(urls).toEqual(["https://sandbox.payfast.co.za/eng/query/validate", "https://www.payfast.co.za/eng/query/validate"]);
  });
});

describe("provider", () => {
  const svc = new PayfastProviderService({}, {
    merchantId: "10000100", merchantKey: "k", passphrase: PASS, mode: "sandbox",
    storefrontUrl: "https://shop.test", backendUrl: "https://api.test", recordSecret: "s3cret",
  });
  it("only supports ZAR and rejects bad amounts", async () => {
    await expect(svc.initiatePayment({ amount: 10, currency_code: "usd" })).rejects.toThrow("ZAR");
    expect(() => toRand(0)).toThrow();
    expect(toRand(180)).toBe("180.00");
  });
  it("ignores client-supplied data when initiating and builds a signed form", async () => {
    const r = await svc.initiatePayment({ amount: 180, currency_code: "zar", context: { idempotency_key: "sess_1" }, data: { payfast_verification: { status: "COMPLETE" } } });
    expect((r.data as any).payfast_verification).toBeNull();
    const form = (r.data as any).payfast_form;
    expect(form.action).toBe("https://sandbox.payfast.co.za/eng/process");
    expect(form.fields.find(([k]: string[]) => k === "notify_url")[1]).toBe("https://api.test/hooks/payfast");
    expect(form.fields.at(-1)[0]).toBe("signature");
    expect(form.fields.find(([k]: string[]) => k === "passphrase")).toBeUndefined();
  });
  it("is pending until a verified COMPLETE record with the same amount exists", async () => {
    const init = (await svc.initiatePayment({ amount: 180, currency_code: "zar", context: { idempotency_key: "s" } })).data as any;
    expect((await svc.authorizePayment({ data: init })).status).toBe("pending");
    const verified = { ...init, payfast_verification: { status: "COMPLETE", pf_payment_id: "1", amount_gross: "180.00", verified_at: "x", proof: makeProof("s3cret", init.m_payment_id, "1", "180.00") } };
    expect((await svc.authorizePayment({ data: verified })).status).toBe("captured");
    const wrongAmount = { ...verified, payfast_verification: { ...verified.payfast_verification, amount_gross: "1.00" } };
    expect((await svc.authorizePayment({ data: wrongAmount })).status).toBe("pending");
    const forged = { ...verified, payfast_verification: { ...verified.payfast_verification, proof: "f".repeat(64) } };
    expect((await svc.authorizePayment({ data: forged })).status).toBe("pending");
    const noProof = { ...init, payfast_verification: { status: "COMPLETE", pf_payment_id: "1", amount_gross: "180.00", verified_at: "x" } };
    expect((await svc.authorizePayment({ data: noProof })).status).toBe("pending");
    const failed = { ...verified, payfast_verification: { ...verified.payfast_verification, status: "FAILED" } };
    expect((await svc.authorizePayment({ data: failed })).status).toBe("pending");
  });
  it("keeps a verified session unchanged on update", async () => {
    const verified = { m_payment_id: "s", amount: "180.00", payfast_verification: { status: "COMPLETE", pf_payment_id: "1", amount_gross: "180.00", verified_at: "x", proof: makeProof("s3cret", "s", "1", "180.00") } };
    const r = await svc.updatePayment({ amount: 180, currency_code: "zar", data: verified });
    expect(r.data).toEqual(verified);
  });
  it("drops verification when the cart total changes afterwards", async () => {
    const verified = { m_payment_id: "s", amount: "180.00", payfast_verification: { status: "COMPLETE", pf_payment_id: "1", amount_gross: "180.00", verified_at: "x", proof: makeProof("s3cret", "s", "1", "180.00") } };
    const r = await svc.updatePayment({ amount: 999, currency_code: "zar", data: verified });
    expect(r.status).toBe("pending");
    expect((r.data as any).amount).toBe("999.00");
    expect((r.data as any).payfast_verification).toBeNull();
  });
  it("refuses automated refunds", async () => {
    await expect(svc.refundPayment({ amount: 1, data: {} })).rejects.toThrow("dashboard");
  });
});

describe("validate url override", () => {
  it("is honoured in sandbox and ignored in live", async () => {
    const urls: string[] = [];
    const spy = async (u: string) => { urls.push(u); return new Response("VALID"); };
    await verifyItn({ ...base, rawBody: itnBody(), fetchImpl: spy as any, validateUrlOverride: "http://localhost:9911/validate" });
    await verifyItn({ ...base, mode: "live", rawBody: itnBody(), fetchImpl: spy as any, validateUrlOverride: "http://localhost:9911/validate" });
    expect(urls).toEqual(["http://localhost:9911/validate", "https://www.payfast.co.za/eng/query/validate"]);
  });
  it("ignores an override that is not localhost", async () => {
    const urls: string[] = [];
    const spy = async (u: string) => { urls.push(u); return new Response("VALID"); };
    await verifyItn({ ...base, rawBody: itnBody(), fetchImpl: spy as any, validateUrlOverride: "http://evil.example.com/validate" });
    expect(urls).toEqual(["https://sandbox.payfast.co.za/eng/query/validate"]);
  });
});
