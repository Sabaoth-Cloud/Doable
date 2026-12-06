import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { chatAccessError } from "../access.js";
import { registerFixErrorRoute } from "../fix-error.js";
import { authMiddleware, type AuthEnv } from "../../../middleware/auth.js";
import { sql, closeDb } from "../../../db/index.js";
import { signAccessToken } from "../../../lib/jwt.js";

const SKIP = process.env.DATABASE_URL ? false : "DATABASE_URL not set";

after(async () => {
  if (!SKIP) await closeDb();
});

test("only members, collaborators and platform admins may run AI on a project", { skip: SKIP }, async () => {
  const tag = randomUUID().slice(0, 8);
  const user = async (name: string, admin = false) => {
    const email = `access-${name}-${tag}@example.test`;
    const [u] = await sql<{ id: string }[]>`
      INSERT INTO users (email, is_platform_admin) VALUES (${email}, ${admin}) RETURNING id
    `;
    return { id: u!.id, email };
  };
  const owner = await user("owner");
  const member = await user("member");
  const viewer = await user("viewer");
  const collaborator = await user("collab");
  const admin = await user("admin", true);
  const stranger = await user("stranger");

  const [ws] = await sql<{ id: string }[]>`
    INSERT INTO workspaces (name, slug, owner_id) VALUES (${`access ${tag}`}, ${`access-${tag}`}, ${owner.id}) RETURNING id
  `;
  for (const [u, role] of [[owner, "owner"], [member, "member"], [viewer, "viewer"]] as const) {
    await sql`INSERT INTO workspace_members (workspace_id, user_id, role) VALUES (${ws!.id}, ${u.id}, ${role}::workspace_role)`;
  }
  const [project] = await sql<{ id: string }[]>`
    INSERT INTO projects (workspace_id, name, slug) VALUES (${ws!.id}, ${`access ${tag}`}, ${`access-${tag}`}) RETURNING id
  `;
  await sql`INSERT INTO project_collaborators (project_id, user_id) VALUES (${project!.id}, ${collaborator.id})`;

  try {
    const check = (u: { id: string }) => chatAccessError(ws!.id, project!.id, u.id);
    assert.equal(await check(owner), null);
    assert.equal(await check(member), null);
    assert.equal(await check(collaborator), null);
    assert.equal(await check(admin), null);
    assert.equal(await check(viewer), "Viewers cannot use AI chat");
    assert.equal(await check(stranger), "Access denied");

    // fix-error refuses before any session or AI work.
    const app = new Hono<AuthEnv>();
    app.use("*", authMiddleware);
    registerFixErrorRoute(app);
    const fix = async (u: { id: string; email: string }) =>
      app.request(`/projects/${project!.id}/chat/fix-error`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${await signAccessToken(u.id, u.email)}`,
        },
        body: JSON.stringify({ error: "boom" }),
      });
    assert.equal((await fix(stranger)).status, 403);
    assert.equal((await fix(viewer)).status, 403);
    assert.equal((await fix(member)).status, 400, "member passes access; project is not scaffolded");
  } finally {
    await sql`DELETE FROM workspaces WHERE id = ${ws!.id}`;
    await sql`DELETE FROM users WHERE email LIKE ${`access-%-${tag}@example.test`}`;
  }
});
