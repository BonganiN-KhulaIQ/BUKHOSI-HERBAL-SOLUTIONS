import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

export const MIN_PASSWORD_LENGTH = 10;

/** Returns a message when the password is unacceptable, otherwise null. */
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }
  if (/^(.)\1+$/.test(password)) return "Password is too easy to guess.";
  return null;
}

type Bucket = { count: number; resetAt: number };

/**
 * Fixed-window limiter, kept in this process's memory (enough for one server
 * process; Cloudflare or another edge limiter should still sit in front).
 */
export function createRateLimiter(limit: number, windowMs: number, now: () => number = Date.now) {
  const buckets = new Map<string, Bucket>();
  return {
    /** Records an attempt; returns seconds to wait when over the limit, else 0. */
    hit(key: string): number {
      const t = now();
      if (buckets.size > 5000) {
        for (const [k, b] of buckets) if (b.resetAt <= t) buckets.delete(k);
      }
      let b = buckets.get(key);
      if (!b || b.resetAt <= t) {
        b = { count: 0, resetAt: t + windowMs };
        buckets.set(key, b);
      }
      b.count += 1;
      return b.count > limit ? Math.ceil((b.resetAt - t) / 1000) : 0;
    },
  };
}

/** Caddy replaces any client-supplied X-Forwarded-For, so the first hop is the real client. */
export function clientIp(req: MedusaRequest): string {
  const xff = req.headers["x-forwarded-for"];
  const first = (Array.isArray(xff) ? xff[0] : xff)?.split(",")[0]?.trim();
  return first || req.ip || "unknown";
}

const limiter = createRateLimiter(20, 15 * 60 * 1000);

/** 20 authentication attempts per 15 minutes per client address. */
export function authRateLimit(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  if (process.env.DISABLE_AUTH_RATE_LIMIT === "true") return next();
  const wait = limiter.hit(clientIp(req));
  if (wait > 0) {
    res.setHeader("Retry-After", String(wait));
    return res.status(429).json({ type: "too_many_requests", message: "Too many attempts. Please try again later." });
  }
  return next();
}

/** Rejects weak passwords on sign-up and password reset. */
export function enforcePasswordRules(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const problem = passwordProblem((req.body as { password?: unknown } | undefined)?.password);
  if (problem) return res.status(400).json({ type: "invalid_data", message: problem });
  return next();
}
