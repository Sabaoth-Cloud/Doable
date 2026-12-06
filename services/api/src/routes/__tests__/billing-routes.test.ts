import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { billingRoutes } from "../billing.js";
import { sql, closeDb } from "../../db/index.js";
import { createPaymentIntent } from "../../lib/payment-intents.js";

const SKIP_DB = process.env.DATABASE_URL ? false : "DATABASE_URL not set";
const KEY = "sk_test_webhook_key";

after(async () => {
  if (!SKIP_DB) await closeDb();
});

// Credits may only be granted by a verified payment webhook or the
// platform-admin /grant route; a member-callable unpaid grant must not return.
test("billing exposes no unpaid top-up grant route", () => {
  const posts = billingRoutes.routes.filter((r) => r.method === "POST").map((r) => r.path);
  assert.ok(!posts.includes("/topup"), `unexpected POST /topup in ${posts.join(", ")}`);
  assert.ok(posts.includes("/top-up"), "Stripe checkout route /top-up should exist");
});

function paystackPost(body: unknown, opts: { sign?: string | null } = {}) {
  const raw = JSON.stringify(body);
  const signature = opts.sign === undefined
    ? createHmac("sha512", KEY).update(raw).digest("hex")
    : opts.sign;
  return billingRoutes.request("/paystack/webhook", {
    method: "POST",
    headers: { "content-type": "application/json", ...(signature ? { "x-paystack-signature": signature } : {}) },
    body: raw,
  });
}

function withKey<T>(fn: () => Promise<T>): Promise<T> {
  const prev = process.env.PAYSTACK_SECRET_KEY;
  process.env.PAYSTACK_SECRET_KEY = KEY;
  return fn().finally(() => {
    if (prev === undefined) delete process.env.PAYSTACK_SECRET_KEY;
    else process.env.PAYSTACK_SECRET_KEY = prev;
  });
}

const charge = (reference: string, amount = 250_000, currency = "NGN") => ({
  event: "charge.success",
  data: { status: "success", reference, amount, currency },
});

test("paystack webhook is off without a secret key", async () => {
  const prev = process.env.PAYSTACK_SECRET_KEY;
  delete process.env.PAYSTACK_SECRET_KEY;
  try {
    assert.equal((await paystackPost(charge(randomUUID()))).status, 503);
  } finally {
    if (prev !== undefined) process.env.PAYSTACK_SECRET_KEY = prev;
  }
});

test("paystack webhook rejects missing, wrong and tampered signatures", () =>
  withKey(async () => {
    assert.equal((await paystackPost(charge(randomUUID()), { sign: null })).status, 401);
    assert.equal((await paystackPost(charge(randomUUID()), { sign: "ab".repeat(64) })).status, 401);
    assert.equal((await paystackPost(charge(randomUUID()), { sign: "not-hex" })).status, 401);
    const signedFor = createHmac("sha512", KEY).update(JSON.stringify(charge(randomUUID(), 1))).digest("hex");
    assert.equal((await paystackPost(charge(randomUUID(), 999_999), { sign: signedFor })).status, 401);
  }));

test("paystack webhook acknowledges signed events it does not fulfil", () =>
  withKey(async () => {
    assert.equal((await paystackPost({ event: "transfer.success", data: {} })).status, 200);
    assert.equal((await paystackPost({ event: "charge.success", data: { status: "failed" } })).status, 200);
    assert.equal((await paystackPost(charge("not-one-of-ours"))).status, 200);
  }));

test("signed paystack charge grants the intent's credits once", { skip: SKIP_DB }, () =>
  withKey(async () => {
    const tag = randomUUID().slice(0, 8);
    const [user] = await sql<{ id: string }[]>`INSERT INTO users (email) VALUES (${`ps-${tag}@example.test`}) RETURNING id`;
    const [ws] = await sql<{ id: string }[]>`
      INSERT INTO workspaces (name, slug, owner_id) VALUES (${`ps ${tag}`}, ${`ps-${tag}`}, ${user!.id}) RETURNING id
    `;
    await sql`INSERT INTO credit_balances (user_id, workspace_id) VALUES (${user!.id}, ${ws!.id})`;
    const rollover = async () => {
      const [row] = await sql<{ rollover_credits: number }[]>`
        SELECT rollover_credits FROM credit_balances WHERE workspace_id = ${ws!.id}
      `;
      return Number(row!.rollover_credits);
    };
    try {
      const reference = await createPaymentIntent({
        provider: "paystack", workspaceId: ws!.id, userId: user!.id,
        credits: 500, amountMinor: 250_000, currency: "NGN",
      });
      const before = await rollover();
      assert.equal((await paystackPost(charge(reference, 100))).status, 200);
      assert.equal(await rollover(), before, "underpaid charge must not grant");
      assert.equal((await paystackPost(charge(reference))).status, 200);
      assert.equal((await paystackPost(charge(reference))).status, 200);
      assert.equal(await rollover(), before + 500);
    } finally {
      await sql`DELETE FROM workspaces WHERE id = ${ws!.id}`;
      await sql`DELETE FROM users WHERE id = ${user!.id}`;
    }
  }));
