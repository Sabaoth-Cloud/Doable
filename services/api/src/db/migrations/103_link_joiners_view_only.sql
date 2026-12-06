-- 103_link_joiners_view_only.sql
-- Share links now grant view-only access: link visitors auto-join as 'viewer'.
-- Before that change they auto-joined as 'editor'. project_collaborators has no
-- column recording how a row was created, so link joiners are identified by a
-- share_link_visits row (written only for non-members opening a public app).
-- Collaborators added explicitly to a private app never have one and are left
-- alone. Workspace members are excluded; their access comes from the workspace.
-- Idempotent: re-running finds no remaining matches.

UPDATE project_collaborators pc
SET role = 'viewer'
WHERE pc.role = 'editor'
  AND EXISTS (
    SELECT 1 FROM share_link_visits v
    WHERE v.project_id = pc.project_id AND v.visitor_user_id = pc.user_id
  )
  AND NOT EXISTS (
    SELECT 1 FROM projects p
    JOIN workspace_members wm ON wm.workspace_id = p.workspace_id AND wm.user_id = pc.user_id
    WHERE p.id = pc.project_id
  );
