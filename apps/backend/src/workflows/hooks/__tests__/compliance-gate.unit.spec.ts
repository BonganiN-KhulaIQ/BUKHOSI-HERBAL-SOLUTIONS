jest.mock("@medusajs/medusa/core-flows", () => {
  const handlers: Record<string, any> = {};
  (globalThis as any).__gateHandlers = handlers;
  const hook = (name: string) => ({ hooks: { validate: (fn: any) => { handlers[name] = fn; } } });
  return { addToCartWorkflow: hook("add"), updateLineItemInCartWorkflow: hook("update"), completeCartWorkflow: hook("complete") };
});
import "../compliance-gate";
const handlers: Record<string, (a: any, c: any) => Promise<void>> = (globalThis as any).__gateHandlers;


const product = (status: string, compliance?: string, title = "P") => ({ title, status, metadata: compliance ? { compliance_status: compliance } : {} });
const container = (rows: any[], entity: "cart" | "variant") => ({ container: {
  resolve: () => ({ graph: async () => ({ data: entity === "cart" ? [{ items: rows.map((p) => ({ variant: p ? { product: p } : null })) }] : rows.map((p) => ({ product: p })) }) }),
} });

describe("compliance gate hooks", () => {
  beforeEach(() => { process.env.PAYFAST_MODE = "sandbox"; });
  it("add: allows sandbox pending_review, blocks restricted", async () => {
    await expect(handlers.add({ input: { items: [{ variant_id: "v1" }] } }, container([product("published", "pending_review")], "variant"))).resolves.toBeUndefined();
    await expect(handlers.add({ input: { items: [{ variant_id: "v1" }] } }, container([product("published", "restricted")], "variant"))).rejects.toThrow(/Not available/);
  });
  it("add: blocks unknown variants (no product record)", async () => {
    await expect(handlers.add({ input: { items: [{ variant_id: "v1" }] } }, container([null], "variant"))).rejects.toThrow(/Not available|no product record/);
  });
  it("live mode blocks pending_review and missing metadata", async () => {
    process.env.PAYFAST_MODE = "live";
    await expect(handlers.add({ input: { items: [{ variant_id: "v1" }] } }, container([product("published", "pending_review")], "variant"))).rejects.toThrow(/Not available|no product record/);
    await expect(handlers.add({ input: { items: [{ variant_id: "v1" }] } }, container([product("published")], "variant"))).rejects.toThrow(/Not available|no product record/);
  });
  it("complete: blocks a product restricted or unpublished after carting", async () => {
    await expect(handlers.complete({ input: { id: "c1" } }, container([product("published", "approved"), product("published", "restricted")], "cart"))).rejects.toThrow(/Not available|no product record/);
    await expect(handlers.complete({ input: { id: "c1" } }, container([product("draft", "approved")], "cart"))).rejects.toThrow(/Not available|no product record/);
    await expect(handlers.complete({ input: { id: "c1" } }, container([product("published", "approved")], "cart"))).resolves.toBeUndefined();
  });
  it("complete and update: fail closed when a cart item has no product", async () => {
    await expect(handlers.complete({ input: { id: "c1" } }, container([null], "cart"))).rejects.toThrow(/Not available|no product record/);
    await expect(handlers.update({ input: { cart_id: "c1" } }, container([null], "cart"))).rejects.toThrow(/Not available|no product record/);
  });
  it("update: blocks restricted items already in the cart", async () => {
    await expect(handlers.update({ input: { cart_id: "c1" } }, container([product("published", "restricted")], "cart"))).rejects.toThrow(/Not available|no product record/);
  });
  it("errors are surfaced as NOT_ALLOWED", async () => {
    await expect(handlers.add({ input: { items: [{ variant_id: "v1" }] } }, container([product("published", "restricted")], "variant"))).rejects.toMatchObject({ type: "not_allowed" });
  });
});
