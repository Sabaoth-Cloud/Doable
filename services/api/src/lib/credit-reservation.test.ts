import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { sql, closeDb } from "../db/index.js";
import {
  TURN_RESERVATION_CREDITS,
  extendTurnHold,
  reserveTurnCredits,
  settleTurnCredits,
  splitRefund,
} from "./credit-reservation.js";

const SKIP_DB = process.env.DATABASE_URL ? false : "DATABASE_URL not set";

after(async () => {
  if (!SKIP_DB) await closeDb();
});

test("refunds go to rollover first, then monthly, then daily", () => {
  const taken = { daily: 5, monthly: 3, rollover: 2 };
  assert.deepEqual(splitRefund(taken, 1), { daily: 0, monthly: 0, rollover: 1 });
  assert.deepEqual(splitRefund(taken, 4), { daily: 0, monthly: 2, rollover: 2 });
  assert.deepEqual(splitRefund(taken, 10), { daily: 5, monthly: 3, rollover: 2 });
  assert.deepEqual(splitRefund(taken, 0), { daily: 0, monthly: 0, rollover: 0 });
});

async function fixture(daily: number, monthly: number, rollover: number) {
  const tag = randomUUID().slice(0, 8);
  const [user] = await sql<{ id: string }[]>`INSERT INTO users (email) VALUES (${`rs-${tag}@example.test`}) RETURNING id`;
  const [ws] = await sql<{ id: string }[]>`
    INSERT INTO workspaces (name, slug, owner_id) VALUES (${`rs ${tag}`}, ${`rs-${tag}`}, ${user!.id}) RETURNING id
  `;
  await sql`
    INSERT INTO credit_balances (user_id, workspace_id, daily_credits, monthly_credits, rollover_credits,
                                 daily_reset_at, monthly_reset_at)
    VALUES (${user!.id}, ${ws!.id}, ${daily}, ${monthly}, ${rollover}, now() + interval '1 day', now() + interval '1 month')
    ON CONFLICT (user_id, workspace_id) DO UPDATE
      SET daily_credits = ${daily}, daily_credits_used = 0, monthly_credits = ${monthly}, monthly_credits_used = 0,
          rollover_credits = ${rollover}, daily_reset_at = now() + interval '1 day',
          monthly_reset_at = now() + interval '1 month'
  `;
  const balance = async () => {
    const [b] = await sql<{ daily_credits_used: number; monthly_credits_used: number; rollover_credits: number }[]>`
      SELECT daily_credits_used, monthly_credits_used, rollover_credits
      FROM credit_balances WHERE user_id = ${user!.id} AND workspace_id = ${ws!.id}
    `;
    return { daily: Number(b!.daily_credits_used), monthly: Number(b!.monthly_credits_used), rollover: Number(b!.rollover_credits) };
  };
  const logged = async () =>
    (await sql<{ credits_consumed: number }[]>`
      SELECT credits_consumed FROM credit_usage_log WHERE workspace_id = ${ws!.id} ORDER BY created_at
    `).map((r) => Number(r.credits_consumed));
  const cleanup = async () => {
    await sql`DELETE FROM workspaces WHERE id = ${ws!.id}`;
    await sql`DELETE FROM users WHERE id = ${user!.id}`;
  };
  return { userId: user!.id, workspaceId: ws!.id, balance, logged, cleanup };
}

test("parallel turns cannot all hold the same balance", { skip: SKIP_DB }, async () => {
  const f = await fixture(15, 0, 0);
  try {
    const holds = await Promise.all([1, 2, 3].map(() => reserveTurnCredits(f.userId, f.workspaceId)));
    assert.deepEqual(holds.map((h) => h.reserved).sort((a, b) => a - b), [0, 5, TURN_RESERVATION_CREDITS]);
    assert.deepEqual(await f.logged(), [], "holds are not logged");
  } finally {
    await f.cleanup();
  }
});

test("settling below the hold refunds the rest to its buckets and logs once", { skip: SKIP_DB }, async () => {
  const f = await fixture(5, 0, 10);
  try {
    const hold = await reserveTurnCredits(f.userId, f.workspaceId);
    assert.deepEqual(hold.buckets, { daily: 5, monthly: 0, rollover: 5 });
    assert.equal(await settleTurnCredits(hold, 3, { actionType: "chat_message" }), 3);
    assert.deepEqual(await f.balance(), { daily: 3, monthly: 0, rollover: 10 });
    assert.deepEqual(await f.logged(), [3]);
  } finally {
    await f.cleanup();
  }
});

test("settling above the hold charges the difference, up to what is left", { skip: SKIP_DB }, async () => {
  const f = await fixture(12, 0, 3);
  try {
    const hold = await reserveTurnCredits(f.userId, f.workspaceId);
    assert.equal(await settleTurnCredits(hold, 40, { actionType: "chat_message" }), 15);
    assert.deepEqual(await f.balance(), { daily: 12, monthly: 0, rollover: 0 });
    assert.deepEqual(await f.logged(), [15]);
  } finally {
    await f.cleanup();
  }
});

test("a turn that did no work returns the whole hold and logs nothing", { skip: SKIP_DB }, async () => {
  const f = await fixture(20, 0, 0);
  try {
    const hold = await reserveTurnCredits(f.userId, f.workspaceId);
    assert.equal(await settleTurnCredits(hold, 0, { actionType: "chat_message" }), 0);
    assert.deepEqual(await f.balance(), { daily: 0, monthly: 0, rollover: 0 });
    assert.deepEqual(await f.logged(), []);
  } finally {
    await f.cleanup();
  }
});

test("a growing turn tops up its hold with headroom and refunds the unused part", { skip: SKIP_DB }, async () => {
  const f = await fixture(50, 0, 0);
  try {
    const hold = await reserveTurnCredits(f.userId, f.workspaceId);
    assert.equal(await extendTurnHold(hold, 15), true);
    assert.equal(hold.reserved, 15 + TURN_RESERVATION_CREDITS);
    assert.equal(await extendTurnHold(hold, 20), true, "still covered, no new hold");
    assert.equal(hold.reserved, 15 + TURN_RESERVATION_CREDITS);
    assert.equal(await settleTurnCredits(hold, 17, { actionType: "chat_message" }), 17);
    assert.deepEqual(await f.balance(), { daily: 17, monthly: 0, rollover: 0 });
    assert.deepEqual(await f.logged(), [17]);
  } finally {
    await f.cleanup();
  }
});

test("a turn stops when the balance cannot cover its cost, and is charged what was left", { skip: SKIP_DB }, async () => {
  const f = await fixture(12, 0, 0);
  try {
    const hold = await reserveTurnCredits(f.userId, f.workspaceId);
    assert.equal(await extendTurnHold(hold, 20), false);
    assert.equal(hold.reserved, 12);
    assert.equal(await settleTurnCredits(hold, 20, { actionType: "chat_message" }), 12);
    assert.deepEqual(await f.balance(), { daily: 12, monthly: 0, rollover: 0 });
  } finally {
    await f.cleanup();
  }
});

test("parallel turns cannot both grow past the balance", { skip: SKIP_DB }, async () => {
  const f = await fixture(25, 0, 0);
  try {
    const a = await reserveTurnCredits(f.userId, f.workspaceId);
    const b = await reserveTurnCredits(f.userId, f.workspaceId);
    const ok = await Promise.all([extendTurnHold(a, 15), extendTurnHold(b, 15)]);
    assert.deepEqual(ok.sort(), [false, true]);
    assert.equal(a.reserved + b.reserved, 25);
  } finally {
    await f.cleanup();
  }
});
