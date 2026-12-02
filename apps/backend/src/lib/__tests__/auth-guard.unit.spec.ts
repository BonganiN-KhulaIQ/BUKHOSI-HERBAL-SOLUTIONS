import { createRateLimiter, passwordProblem } from "../auth-guard";

describe("passwordProblem", () => {
  it("rejects short, empty and non-string passwords", () => {
    expect(passwordProblem("a")).toMatch(/at least 10/);
    expect(passwordProblem("123456789")).toMatch(/at least 10/);
    expect(passwordProblem(undefined)).toMatch(/at least 10/);
    expect(passwordProblem(12345678901)).toMatch(/at least 10/);
  });
  it("rejects a single repeated character", () => {
    expect(passwordProblem("aaaaaaaaaaaa")).toMatch(/easy to guess/);
  });
  it("accepts a reasonable password", () => {
    expect(passwordProblem("tea-farm-2026")).toBeNull();
  });
});

describe("createRateLimiter", () => {
  it("allows up to the limit, then asks to wait", () => {
    const t = 0;
    const l = createRateLimiter(3, 1000, () => t);
    expect([l.hit("a"), l.hit("a"), l.hit("a")]).toEqual([0, 0, 0]);
    expect(l.hit("a")).toBeGreaterThan(0);
  });
  it("tracks addresses separately and resets after the window", () => {
    let t = 0;
    const l = createRateLimiter(1, 1000, () => t);
    expect(l.hit("a")).toBe(0);
    expect(l.hit("a")).toBeGreaterThan(0);
    expect(l.hit("b")).toBe(0);
    t = 1500;
    expect(l.hit("a")).toBe(0);
  });
});
