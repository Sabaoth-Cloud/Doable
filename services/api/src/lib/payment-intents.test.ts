import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql, closeDb } from "../db/index.js";
import { createPaymentIntent, fulfilPaymentIntent } from "./payment-intents.js";

const SKIP = process.env.DATABASE_URL ? false : "DATABASE_URL not set";

after(async () => {
  if (!SKIP) await closeDb();
});

async function fixture() {
  const tag = randomUUID().slice(0, 8);
  const [user] = await sql<{ id: string }[]>`
    INSERT INTO users (email) VALUES (${`pay-${tag}@example.test`}) RETURNING id
  `;
  const [ws] = await sql<{ id: string }[]>`
    INSERT INTO workspaces (name, slug, owner_id) VALUES (${`pay ${tag}`}, ${`pay-${tag}`}, ${user!.id}) RETURNING id
  `;
  await sql`INSERT INTO credit_balances (user_id, workspace_id) VALUES (${user!.id}, ${ws!.id})`;
  const rollover = async () => {
    const [row] = await sql<{ rollover_credits: number }[]>`
      SELECT rollover_credits FROM credit_balances WHERE workspace_id = ${ws!.id}
    `;
    return Number(row!.rollover_credits);
  };
  const cleanup = async () => {
    await sql`DELETE FROM workspaces WHERE id = ${ws!.id}`;
    await sql`DELETE FROM users WHERE id = ${user!.id}`;
  };
  return { userId: user!.id, workspaceId: ws!.id, rollover, cleanup };
}

test("fulfils once across repeated and concurrent deliveries", { skip: SKIP }, async () => {
  const f = await fixture();
  try {
    const ref = await createPaymentIntent({
      provider: "paystack", workspaceId: f.workspaceId, userId: f.userId,
      credits: 500, amountMinor: 250_000, currency: "NGN",
    });
    const before = await f.rollover();
    const paid = { amountMinor: 250_000, currency: "ngn" };
    const results = await Promise.all([
      fulfilPaymentIntent(ref, "paystack", paid),
      fulfilPaymentIntent(ref, "paystack", paid),
      fulfilPaymentIntent(ref, "paystack", paid),
    ]);
    assert.deepEqual(results.sort(), ["already_fulfilled", "already_fulfilled", "fulfilled"]);
    assert.equal(await fulfilPaymentIntent(ref, "paystack", paid), "already_fulfilled");
    assert.equal(await f.rollover(), before + 500);
  } finally {
    await f.cleanup();
  }
});

test("refuses a mismatched amount, currency or provider and grants nothing", { skip: SKIP }, async () => {
  const f = await fixture();
  try {
    const ref = await createPaymentIntent({
      provider: "stripe", workspaceId: f.workspaceId, userId: f.userId,
      credits: 100, amountMinor: 500, currency: "USD",
    });
    const before = await f.rollover();
    assert.equal(await fulfilPaymentIntent(ref, "stripe", { amountMinor: 499, currency: "usd" }), "amount_mismatch");
    assert.equal(await fulfilPaymentIntent(ref, "stripe", { amountMinor: 500, currency: "ngn" }), "amount_mismatch");
    assert.equal(await fulfilPaymentIntent(ref, "stripe", { amountMinor: null, currency: "usd" }), "amount_mismatch");
    assert.equal(await fulfilPaymentIntent(ref, "paystack", { amountMinor: 500, currency: "usd" }), "unknown");
    assert.equal(await fulfilPaymentIntent("not-a-uuid", "stripe", { amountMinor: 500, currency: "usd" }), "unknown");
    assert.equal(await f.rollover(), before);
    assert.equal(await fulfilPaymentIntent(ref, "stripe", { amountMinor: 500, currency: "usd" }), "fulfilled");
    assert.equal(await f.rollover(), before + 100);
  } finally {
    await f.cleanup();
  }
});
