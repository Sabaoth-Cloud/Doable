import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Paystack signs each webhook with HMAC-SHA512 of the raw request body, keyed
 * by the secret key, hex-encoded in `x-paystack-signature`. Verify against the
 * exact bytes received; re-serialised JSON would not match.
 */
export function verifyPaystackSignature(
  rawBody: Buffer,
  signature: string | undefined,
  secretKey: string,
): boolean {
  if (!signature || !secretKey) return false;
  const expected = createHmac("sha512", secretKey).update(rawBody).digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
