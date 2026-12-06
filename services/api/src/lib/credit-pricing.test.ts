import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { creditQueries } from "@doable/db/queries/credits";
import { sql, closeDb } from "../db/index.js";
import { creditsForCost } from "./credit-pricing.js";

const SKIP_DB = process.env.DATABASE_URL ? false : "DATABASE_URL not set";

after(async () => {
  if (!SKIP_DB) await closeDb();
});

function withRate<T>(rate: string | undefined, fn: () => T): T {
  const prev = process.env.CREDITS_PER_USD;
  if (rate === undefined) delete process.env.CREDITS_PER_USD;
  else process.env.CREDITS_PER_USD = rate;
  try {
    return fn();
  } finally {
    if (prev === undefined) delete process.env.CREDITS_PER_USD;
    else process.env.CREDITS_PER_USD = prev;
  }
}

test("converts model cost to credits, rounding up, minimum 1", () =>
  withRate(undefined, () => {
    assert.equal(creditsForCost(0), 1);
    assert.equal(creditsForCost(-1), 1);
    assert.equal(creditsForCost(Number.NaN), 1);
    assert.equal(creditsForCost(0.001), 1);
    assert.equal(creditsForCost(0.07), 7, "float noise must not add a credit");
    assert.equal(creditsForCost(0.071), 8);
    assert.equal(creditsForCost(1.5), 150);
  }));

test("CREDITS_PER_USD sets the rate; invalid values fall back to 100", () => {
  assert.equal(withRate("250", () => creditsForCost(0.1)), 25);
  assert.equal(withRate("abc", () => creditsForCost(0.1)), 10);
  assert.equal(withRate("0", () => creditsForCost(0.1)), 10);
});

test("a charge above the balance takes what is left and logs the amount charged", { skip: SKIP_DB }, async () => {
  const tag = randomUUID().slice(0, 8);
  const [user] = await sql<{ id: string }[]>`INSERT INTO users (email) VALUES (${`cr-${tag}@example.test`}) RETURNING id`;
  const [ws] = await sql<{ id: string }[]>`
    INSERT INTO workspaces (name, slug, owner_id) VALUES (${`cr ${tag}`}, ${`cr-${tag}`}, ${user!.id}) RETURNING id
  `;
  await sql`
    INSERT INTO credit_balances (user_id, workspace_id, daily_credits, monthly_credits, rollover_credits,
                                 daily_reset_at, monthly_reset_at)
    VALUES (${user!.id}, ${ws!.id}, 5, 0, 2, now() + interval '1 day', now() + interval '1 month')
    ON CONFLICT (user_id, workspace_id) DO UPDATE
      SET daily_credits = 5, daily_credits_used = 0, monthly_credits = 0, monthly_credits_used = 0,
          rollover_credits = 2, daily_reset_at = now() + interval '1 day', monthly_reset_at = now() + interval '1 month'
  `;
  const credits = creditQueries(sql);
  try {
    assert.deepEqual(
      await credits.consumeCredits(user!.id, ws!.id, 3, { actionType: "chat_message" }),
      { success: true, remaining: 4, charged: 3, buckets: { daily: 3, monthly: 0, rollover: 0 } },
    );
    assert.deepEqual(
      await credits.consumeCredits(user!.id, ws!.id, 10, { actionType: "chat_message" }),
      { success: false, remaining: 0, charged: 4, buckets: { daily: 2, monthly: 0, rollover: 2 } },
    );
    assert.deepEqual(
      await credits.consumeCredits(user!.id, ws!.id, 1, { actionType: "chat_message" }),
      { success: false, remaining: 0, charged: 0, buckets: { daily: 0, monthly: 0, rollover: 0 } },
    );
    const logged = await sql<{ credits_consumed: number }[]>`
      SELECT credits_consumed FROM credit_usage_log WHERE workspace_id = ${ws!.id} ORDER BY created_at
    `;
    assert.deepEqual(logged.map((r) => Number(r.credits_consumed)), [3, 4]);
    await assert.rejects(credits.consumeCredits(user!.id, ws!.id, 1.5, { actionType: "chat_message" }));
  } finally {
    await sql`DELETE FROM workspaces WHERE id = ${ws!.id}`;
    await sql`DELETE FROM users WHERE id = ${user!.id}`;
  }
});
