/**
 * Run:  pnpm exec tsx --test services/api/src/auth/__tests__/firstUserBootstrap.test.ts
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isValidBootstrapToken } from "../firstUserBootstrap.js";

const token = "a".repeat(64);
const now = Date.parse("2026-12-06T12:00:00Z");
const later = "2026-12-07T12:00:00Z";

describe("isValidBootstrapToken", () => {
  it("accepts the operator token before it expires", () => {
    assert.equal(isValidBootstrapToken(token, token, later, now), true);
  });
  it("rejects a signup without a token, so signing up first grants nothing", () => {
    assert.equal(isValidBootstrapToken(undefined, token, later, now), false);
    assert.equal(isValidBootstrapToken("", token, later, now), false);
  });
  it("rejects a wrong token or an unset operator token", () => {
    assert.equal(isValidBootstrapToken("b".repeat(64), token, later, now), false);
    assert.equal(isValidBootstrapToken(token, undefined, later, now), false);
  });
  it("fails closed on a missing, past or unparseable expiry", () => {
    assert.equal(isValidBootstrapToken(token, token, null, now), false);
    assert.equal(isValidBootstrapToken(token, token, "2026-12-05T12:00:00Z", now), false);
    assert.equal(isValidBootstrapToken(token, token, "not-a-date", now), false);
  });
});
