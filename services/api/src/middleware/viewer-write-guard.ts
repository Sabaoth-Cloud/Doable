import { createMiddleware } from "hono/factory";
import { sql } from "../db/index.js";
import { verifyAccessToken } from "../lib/jwt.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
// Requests a view-only visitor needs to open and run the app without changing it.
const VIEWER_ALLOWED = ["view", "star", "scaffold", "download", "connector-proxy-token", "dev-server/restart"];

export interface ProjectGrant {
  workspaceMember: boolean;
  collaboratorRole: string | null;
  isPublic: boolean;
}

/**
 * A caller is view-only when their only route to the project is a viewer
 * collaborator row or link sharing (which auto-joins as a viewer).
 */
export function isViewOnly(g: ProjectGrant): boolean {
  if (g.workspaceMember) return false;
  if (g.collaboratorRole) return g.collaboratorRole === "viewer";
  return g.isPublic;
}

export function needsWriteCheck(method: string, path: string, projectId: string): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return false;
  const rest = path.slice(path.indexOf(`/projects/${projectId}`) + `/projects/${projectId}/`.length).replace(/\/$/, "");
  return !VIEWER_ALLOWED.includes(rest);
}

/**
 * Runs before the project routers, so it verifies the bearer token itself.
 * Requests without a valid token pass through to the routers' own auth,
 * which rejects them.
 */
export const viewerWriteGuard = createMiddleware(async (c, next) => {
  const projectId = c.req.param("id") ?? "";
  if (!UUID_RE.test(projectId) || !needsWriteCheck(c.req.method, c.req.path, projectId)) return next();

  const auth = c.req.header("Authorization");
  if (!auth?.startsWith("Bearer ")) return next();
  let userId: string;
  try {
    userId = (await verifyAccessToken(auth.slice(7))).sub;
  } catch {
    return next();
  }
  if (!userId || !UUID_RE.test(userId)) return next();

  const [row] = await sql<{ workspace_member: boolean; collaborator_role: string | null; is_public: boolean }[]>`
    SELECT
      EXISTS (SELECT 1 FROM workspace_members wm WHERE wm.workspace_id = p.workspace_id AND wm.user_id = ${userId}) AS workspace_member,
      (SELECT pc.role FROM project_collaborators pc WHERE pc.project_id = p.id AND pc.user_id = ${userId}) AS collaborator_role,
      p.visibility = 'public' AS is_public
    FROM projects p
    WHERE p.id = ${projectId}
  `;
  if (!row || !isViewOnly({ workspaceMember: row.workspace_member, collaboratorRole: row.collaborator_role, isPublic: row.is_public })) {
    return next();
  }

  const [admin] = await sql<{ is_platform_admin: boolean }[]>`
    SELECT is_platform_admin FROM users WHERE id = ${userId}
  `;
  if (admin?.is_platform_admin) return next();

  return c.json({ error: "You have view-only access to this app" }, 403);
});
