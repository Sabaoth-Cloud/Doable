/**
 * Run:  pnpm exec tsx --test services/api/src/ai/__tests__/platform-provider.test.ts
 */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isPlatformProvider } from "../platform-provider.js";

const platform = { type: "openai" as const, baseUrl: "https://openrouter.ai/api/v1", apiKey: "sk-platform" };

describe("isPlatformProvider", () => {
  it("accepts the platform provider, ignoring a trailing slash", () => {
    assert.equal(isPlatformProvider({ ...platform, baseUrl: "https://openrouter.ai/api/v1/" }, platform), true);
  });
  it("rejects a user's own key on the same host", () => {
    assert.equal(isPlatformProvider({ ...platform, apiKey: "sk-user" }, platform), false);
  });
  it("rejects the platform key sent to another host", () => {
    assert.equal(isPlatformProvider({ ...platform, baseUrl: "https://evil.example/v1" }, platform), false);
  });
  it("rejects a missing provider or key", () => {
    assert.equal(isPlatformProvider(undefined, platform), false);
    assert.equal(isPlatformProvider({ type: "openai", baseUrl: platform.baseUrl }, platform), false);
  });
});
