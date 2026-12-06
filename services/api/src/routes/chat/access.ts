import { workspaceQueries } from "@doable/db";
import { sql } from "../../db/index.js";

/**
 * Who may run AI work on a project: workspace members other than viewers,
 * project collaborators, and platform admins. Returns the reason to refuse,
 * or null when allowed.
 */
export async function chatAccessError(workspaceId: string, projectId: string, userId: string): Promise<string | null> {
  const role = await workspaceQueries(sql).getMemberRole(workspaceId, userId);
  if (role === "viewer") return "Viewers cannot use AI chat";
  if (role) return null;
  const [collab] = await sql<{ role: string }[]>`
    SELECT role FROM project_collaborators WHERE project_id = ${projectId} AND user_id = ${userId}
  `;
  if (collab) return null;
  const [admin] = await sql<{ is_platform_admin: boolean }[]>`
    SELECT is_platform_admin FROM users WHERE id = ${userId}
  `;
  return admin?.is_platform_admin ? null : "Access denied";
}
