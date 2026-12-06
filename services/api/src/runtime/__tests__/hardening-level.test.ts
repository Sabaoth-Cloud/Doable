/**
 * Run:  pnpm exec tsx --test services/api/src/runtime/__tests__/hardening-level.test.ts
 */
import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { shouldJail } from "../hardening-level.js";

const realPlatform = process.platform;
const realHardening = process.env.DOABLE_HARDENING;

function setPlatform(p: NodeJS.Platform) {
  Object.defineProperty(process, "platform", { value: p });
}

describe("shouldJail", () => {
  afterEach(() => {
    setPlatform(realPlatform);
    if (realHardening === undefined) delete process.env.DOABLE_HARDENING;
    else process.env.DOABLE_HARDENING = realHardening;
  });

  it("jails on Linux unless hardening is off", () => {
    setPlatform("linux");
    delete process.env.DOABLE_HARDENING;
    assert.equal(shouldJail(), true);
    process.env.DOABLE_HARDENING = "relaxed";
    assert.equal(shouldJail(), true);
    process.env.DOABLE_HARDENING = "off";
    assert.equal(shouldJail(), false);
  });

  it("never jails on macOS or Windows, even at full hardening", () => {
    process.env.DOABLE_HARDENING = "full";
    for (const p of ["darwin", "win32"] as const) {
      setPlatform(p);
      assert.equal(shouldJail(), false, p);
    }
  });
});
