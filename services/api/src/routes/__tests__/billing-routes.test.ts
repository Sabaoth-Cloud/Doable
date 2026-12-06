import { test } from "node:test";
import assert from "node:assert/strict";
import { billingRoutes } from "../billing.js";

// Credits may only be granted by a verified payment webhook or the
// platform-admin /grant route; a member-callable unpaid grant must not return.
test("billing exposes no unpaid top-up grant route", () => {
  const posts = billingRoutes.routes.filter((r) => r.method === "POST").map((r) => r.path);
  assert.ok(!posts.includes("/topup"), `unexpected POST /topup in ${posts.join(", ")}`);
  assert.ok(posts.includes("/top-up"), "Stripe checkout route /top-up should exist");
});
