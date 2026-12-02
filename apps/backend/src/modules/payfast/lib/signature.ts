import { createHash, timingSafeEqual } from "crypto";

/** PHP-style urlencode, as used by PayFast: spaces become "+", and !'()*~ are percent-encoded. */
export const pfEncode = (value: string): string =>
  encodeURIComponent(value)
    .replace(/[!'()*~]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())
    .replace(/%20/g, "+");

export type Pair = [string, string];

const md5 = (s: string) => createHash("md5").update(s).digest("hex");

/**
 * Outgoing payment form: variables in the documented order, trimmed, empty ones
 * left out. The passphrase is appended and never sent anywhere.
 */
export function signRequest(fields: Pair[], passphrase?: string): string {
  const parts = fields
    .map(([k, v]) => [k, String(v).trim()] as Pair)
    .filter(([k, v]) => k !== "signature" && v !== "")
    .map(([k, v]) => `${k}=${pfEncode(v)}`);
  if (passphrase) parts.push(`passphrase=${pfEncode(passphrase.trim())}`);
  return md5(parts.join("&"));
}

/**
 * Incoming notification: every received variable in received order except
 * "signature". `includeEmpty` mirrors PayFast's reference code (empty values
 * count); the fallback without them is tried by `verifySignature`.
 */
export function paramString(pairs: Pair[], includeEmpty: boolean): string {
  return pairs
    .filter(([k, v]) => k !== "signature" && (includeEmpty || v.trim() !== ""))
    .map(([k, v]) => `${k}=${pfEncode(v.trim())}`)
    .join("&");
}

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a.toLowerCase());
  const y = Buffer.from(b.toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
};

export function verifySignature(pairs: Pair[], passphrase?: string): boolean {
  const received = pairs.find(([k]) => k === "signature")?.[1];
  if (!received) return false;
  return [true, false].some((includeEmpty) => {
    let s = paramString(pairs, includeEmpty);
    if (passphrase) s += `&passphrase=${pfEncode(passphrase.trim())}`;
    return safeEqual(md5(s), received);
  });
}

export const parseBody = (raw: string): Pair[] =>
  Array.from(new URLSearchParams(raw).entries());
