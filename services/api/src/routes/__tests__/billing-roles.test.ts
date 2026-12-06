import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { billingRoutes } from "../billing.js";
import { sql, closeDb } from "../../db/index.js";
import { signAccessToken } from "../../lib/jwt.js";

const SKIP = process.env.DATABASE_URL ? false : "DATABASE_URL not set";

after(async () => {
  if (!SKIP) await closeDb();
});

test("only owners and admins can subscribe, open the portal or cancel", { skip: SKIP }, async () => {
  const tag = randomUUID().slice(0, 8);
  const users: Record<string, { id: string; email: string }> = {};
  for (const role of ["owner", "admin", "member", "viewer"]) {
    const email = `roles-${role}-${tag}@example.test`;
    const [u] = await sql<{ id: string }[]>`INSERT INTO users (email) VALUES (${email}) RETURNING id`;
    users[role] = { id: u!.id, email };
  }
  const [ws] = await sql<{ id: string }[]>`
    INSERT INTO workspaces (name, slug, owner_id, plan)
    VALUES (${`roles ${tag}`}, ${`roles-${tag}`}, ${users.owner!.id}, 'pro') RETURNING id
  `;
  for (const [role, u] of Object.entries(users)) {
    await sql`INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (${ws!.id}, ${u.id}, ${role}::workspace_role)`;
  }
  const post = async (role: string, path: string, body: object) =>
    billingRoutes.request(path, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${await signAccessToken(users[role]!.id, users[role]!.email)}`,
      },
      body: JSON.stringify({ workspaceId: ws!.id, ...body }),
    });

  const prevStripe = process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_SECRET_KEY;
  try {
    for (const role of ["member", "viewer"]) {
      assert.equal((await post(role, "/subscribe", { planId: "pro" })).status, 403, `${role} subscribe`);
      assert.equal((await post(role, "/cancel", {})).status, 403, `${role} cancel`);
    }
    const [still] = await sql<{ plan: string }[]>`SELECT plan FROM workspaces WHERE id = ${ws!.id}`;
    assert.equal(still!.plan, "pro");

    // Without Stripe, cancel downgrades directly; the owner and admins may.
    assert.equal((await post("admin", "/cancel", {})).status, 200);
    const [after] = await sql<{ plan: string }[]>`SELECT plan FROM workspaces WHERE id = ${ws!.id}`;
    assert.equal(after!.plan, "free");
    assert.equal((await post("owner", "/cancel", {})).status, 200);

    // The portal needs Stripe; with a placeholder key the role check still runs first.
    process.env.STRIPE_SECRET_KEY = "sk_test_placeholder";
    assert.equal((await post("member", "/portal", {})).status, 403);
    assert.equal((await post("owner", "/portal", {})).status, 404, "owner passes the role check; no billing account yet");
  } finally {
    if (prevStripe === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = prevStripe;
    await sql`DELETE FROM workspaces WHERE id = ${ws!.id}`;
    for (const u of Object.values(users)) await sql`DELETE FROM users WHERE id = ${u.id}`;
  }
});
