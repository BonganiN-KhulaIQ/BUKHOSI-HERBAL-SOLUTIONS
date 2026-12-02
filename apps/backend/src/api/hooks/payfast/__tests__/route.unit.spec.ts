import { createHash } from "crypto";
import { pfEncode } from "../../../../modules/payfast/lib/signature";

const runWorkflow = jest.fn();
jest.mock("@medusajs/medusa/core-flows", () => ({ processPaymentWorkflow: () => ({ run: runWorkflow }) }));

import { POST } from "../route";

const MERCHANT = "10000100";
const md5 = (s: string) => createHash("md5").update(s).digest("hex");
const itnBody = (over: Record<string, string> = {}) => {
  const pairs: [string, string][] = [
    ["m_payment_id", "sess_1"], ["pf_payment_id", over.pf_payment_id ?? "1"], ["payment_status", over.payment_status ?? "COMPLETE"],
    ["amount_gross", over.amount_gross ?? "180.00"], ["merchant_id", MERCHANT],
  ];
  const sig = md5(pairs.map(([k, v]) => `${k}=${pfEncode(v)}`).join("&"));
  return Buffer.from(new URLSearchParams([...pairs, ["signature", sig]]).toString());
};

function newLock() {
  let chain: Promise<unknown> = Promise.resolve();
  return { execute: (_k: string, fn: () => Promise<void>) => (chain = chain.then(fn, fn)) };
}

function harness(opts: { lock?: ReturnType<typeof newLock>; rawBody?: Buffer | string; sessionAmount?: number; hasSession?: boolean; orderExists?: () => boolean } = {}) {
  const logs: string[] = [];
  const logger = { warn: (m: string) => logs.push(m), info: (m: string) => logs.push(m), error: (m: string) => logs.push(m) };
  const session = { id: "sess_1", payment_collection_id: "pc_1", amount: opts.sessionAmount ?? 180, currency_code: "zar",
    data: { m_payment_id: "sess_1", amount: "180.00" } };
  const payment = { listPaymentSessions: jest.fn(async () => (opts.hasSession === false ? [] : [session])), updatePaymentSession: jest.fn(async () => ({})) };
  const query = { graph: jest.fn(async ({ entity }: any) =>
    entity === "cart_payment_collection" ? { data: [{ cart_id: "cart_1" }] } : { data: opts.orderExists?.() ? [{ order_id: "o1" }] : [] }) };
  const locking = opts.lock ?? newLock(); // serialises callers per key, like the real locking module
  const services: Record<string, unknown> = { logger, payment, query, locking };
  const scope = { resolve: (k: string) => services[k] };
  const req: any = { scope, rawBody: "rawBody" in opts ? opts.rawBody : itnBody() };
  const res: any = { code: 0, status(c: number) { this.code = c; return this; }, send() { return this; }, sendStatus(c: number) { this.code = c; return this; } };
  return { req, res, logs, payment, query };
}

const origFetch = global.fetch;
beforeEach(() => {
  runWorkflow.mockReset();
  process.env.PAYFAST_MERCHANT_ID = MERCHANT;
  process.env.PAYFAST_MERCHANT_KEY = "key";
  process.env.PAYFAST_PASSPHRASE = "";
  process.env.PAYFAST_MODE = "sandbox";
  process.env.PAYFAST_RECORD_SECRET = "x".repeat(32);
  delete process.env.PAYFAST_SANDBOX_VALIDATE_URL;
  global.fetch = (async () => new Response("VALID")) as any;
});
afterAll(() => { global.fetch = origFetch; });

describe("ITN route", () => {
  it("404s when PayFast is not configured", async () => {
    delete process.env.PAYFAST_MERCHANT_ID;
    const h = harness(); await POST(h.req, h.res);
    expect(h.res.code).toBe(404);
  });
  it.each([["empty body", ""], ["no m_payment_id", "payment_status=COMPLETE"], ["undefined body", undefined]])("400s on %s", async (_n, raw) => {
    const h = harness({ rawBody: raw as any }); await POST(h.req, h.res);
    expect(h.res.code).toBe(400); expect(runWorkflow).not.toHaveBeenCalled();
  });
  it("400s for an unknown or expired session", async () => {
    const h = harness({ hasSession: false }); await POST(h.req, h.res);
    expect(h.res.code).toBe(400); expect(runWorkflow).not.toHaveBeenCalled();
  });
  it("400s when the session amount no longer matches the recorded one", async () => {
    const h = harness({ sessionAmount: 250 }); await POST(h.req, h.res);
    expect(h.res.code).toBe(400); expect(runWorkflow).not.toHaveBeenCalled();
  });
  it.each(["PENDING", "FAILED", "CANCELLED"])("acknowledges %s without paying (also as a late message after COMPLETE)", async (st) => {
    const h = harness({ rawBody: itnBody({ payment_status: st }), orderExists: () => true }); await POST(h.req, h.res);
    expect(h.res.code).toBe(200); expect(runWorkflow).not.toHaveBeenCalled(); expect(h.payment.updatePaymentSession).not.toHaveBeenCalled();
  });
  it("PENDING then COMPLETE pays exactly once", async () => {
    const p = harness({ rawBody: itnBody({ payment_status: "PENDING" }) }); await POST(p.req, p.res);
    const c = harness(); await POST(c.req, c.res);
    expect(p.res.code).toBe(200); expect(c.res.code).toBe(200); expect(runWorkflow).toHaveBeenCalledTimes(1);
  });
  it("a duplicate COMPLETE with a different pf_payment_id creates nothing once an order exists", async () => {
    const h = harness({ rawBody: itnBody({ pf_payment_id: "999" }), orderExists: () => true }); await POST(h.req, h.res);
    expect(h.res.code).toBe(200); expect(runWorkflow).not.toHaveBeenCalled();
  });
  it("5 simultaneous COMPLETE notifications run the workflow once", async () => {
    let ordered = false;
    runWorkflow.mockImplementation(async () => { await new Promise((r) => setTimeout(r, 20)); ordered = true; });
    const lock = newLock();
    const hs = Array.from({ length: 5 }, () => harness({ lock, orderExists: () => ordered }));
    await Promise.all(hs.map((h) => POST(h.req, h.res)));
    expect(hs.every((h) => h.res.code === 200)).toBe(true);
    expect(runWorkflow).toHaveBeenCalledTimes(1);
  });
  it("returns 500 (PayFast retries) when the workflow fails, then succeeds on retry", async () => {
    runWorkflow.mockRejectedValueOnce(new Error("db down"));
    const a = harness(); await POST(a.req, a.res);
    const b = harness(); await POST(b.req, b.res);
    expect(a.res.code).toBe(500); expect(b.res.code).toBe(200); expect(runWorkflow).toHaveBeenCalledTimes(2);
  });
  it("paid but restricted: 200, no retry loop, manual refund logged", async () => {
    runWorkflow.mockRejectedValueOnce(Object.assign(new Error("Not available to order"), { type: "not_allowed" }));
    const h = harness(); await POST(h.req, h.res);
    expect(h.res.code).toBe(200);
    expect(h.logs.join("\n")).toMatch(/Manual refund required/);
  });
  it("never logs the body, merchant key or passphrase", async () => {
    process.env.PAYFAST_PASSPHRASE = "topsecretpass";
    const h = harness({ rawBody: itnBody({ amount_gross: "1.00" }) }); await POST(h.req, h.res);
    const all = h.logs.join("\n");
    expect(all).not.toMatch(/topsecretpass|amount_gross|signature=|key/);
  });
});
