import { assertAllOrderable, isOrderable } from "../compliance";

describe("compliance gate", () => {
  it("fails closed when metadata is missing or unknown", () => {
    expect(isOrderable(undefined, "live")).toBe(false);
    expect(isOrderable({}, "sandbox")).toBe(false);
    expect(isOrderable({ compliance_status: "whatever" }, "sandbox")).toBe(false);
  });
  it("blocks restricted always", () => {
    for (const m of ["sandbox", "live", "none"] as const) {
      expect(isOrderable({ compliance_status: "restricted" }, m)).toBe(false);
    }
  });
  it("allows approved; allows pending_review only in sandbox", () => {
    expect(isOrderable({ compliance_status: "approved" }, "live")).toBe(true);
    expect(isOrderable({ compliance_status: "pending_review" }, "sandbox")).toBe(true);
    expect(isOrderable({ compliance_status: "pending_review" }, "live")).toBe(false);
    expect(isOrderable({ compliance_status: "pending_review" }, "none")).toBe(false);
  });
  it("rejects a cart containing any blocked or unpublished product", () => {
    const ok = { title: "A", status: "published", metadata: { compliance_status: "approved" } };
    const bad = { title: "B", status: "published", metadata: { compliance_status: "restricted" } };
    const draft = { title: "C", status: "draft", metadata: { compliance_status: "approved" } };
    expect(() => assertAllOrderable([ok], "live")).not.toThrow();
    expect(() => assertAllOrderable([ok, bad], "live")).toThrow("B");
    expect(() => assertAllOrderable([draft], "live")).toThrow("C");
  });
});
