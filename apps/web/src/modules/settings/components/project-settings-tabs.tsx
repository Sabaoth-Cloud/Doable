"use client";

import { useState, useEffect } from "react";
import { Server, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiFetch, type ApiProject } from "@/lib/api";
import { getColorClass } from "@/modules/environments/env-shared";
import { SectionCard } from "./project-settings-shared";

// ═══════════════════════════════════════════════════════════════
// ENVIRONMENTS TAB
// ═══════════════════════════════════════════════════════════════

export function EnvironmentsTab({
  project,
  addToast,
}: {
  project: ApiProject;
  addToast: (type: "success" | "error", msg: string) => void;
}) {
  const [environments, setEnvironments] = useState<Array<{
    id: string; name: string; icon: string; color: string; description: string;
    is_template: boolean; created_at: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [projectEnvId, setProjectEnvId] = useState<string | null>(null);
  const [savingProjectEnv, setSavingProjectEnv] = useState(false);

  const workspaceId = project.workspace_id;

  useEffect(() => {
    if (!workspaceId) { setLoading(false); return; }
    Promise.all([
      apiFetch<{ data: typeof environments }>(`/workspaces/${workspaceId}/environments`),
      apiFetch<{ data: { environment_id: string } | null }>(`/projects/${project.id}/environment`),
    ])
      .then(([envRes, projEnvRes]) => {
        setEnvironments(envRes.data);
        setProjectEnvId(projEnvRes.data?.environment_id ?? null);
      })
      .catch((err) => addToast("error", err instanceof Error ? err.message : "Couldn't load environments."))
      .finally(() => setLoading(false));
  }, [workspaceId, project.id, addToast]);

  return (
    <div className="space-y-6">
      {/* Per-Project Environment Override */}
      <SectionCard
        title="Environment for this app"
        description="The AI uses the skills, rules, knowledge and connectors of the environment you pick here."
      >
        {loading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : environments.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            This workspace has no environments yet. Create one in workspace settings, under Environments.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-col gap-2">
              <select
                aria-label="Environment for this app"
                value={projectEnvId ?? ""}
                disabled={savingProjectEnv}
                onChange={async (e) => {
                  const envId = e.target.value;
                  setSavingProjectEnv(true);
                  try {
                    if (envId) {
                      await apiFetch(`/projects/${project.id}/environment`, {
                        method: "PUT",
                        body: JSON.stringify({ environmentId: envId }),
                      });
                      setProjectEnvId(envId);
                    } else {
                      await apiFetch(`/projects/${project.id}/environment`, { method: "DELETE" });
                      setProjectEnvId(null);
                    }
                  } catch (err) {
                    addToast("error", err instanceof Error ? err.message : "Couldn't change the environment.");
                  } finally {
                    setSavingProjectEnv(false);
                  }
                }}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                <option value="">Workspace default</option>
                {environments.map((env) => (
                  <option key={env.id} value={env.id}>
                    {env.icon} {env.name}
                  </option>
                ))}
              </select>
              {projectEnvId && (
                <p className="text-xs text-muted-foreground">
                  This app uses its own environment instead of the workspace default.
                </p>
              )}
              {!projectEnvId && (
                <p className="text-xs text-muted-foreground">
                  This app uses the workspace default.
                </p>
              )}
            </div>
          </div>
        )}
      </SectionCard>

      {/* Environment Presets */}
      <SectionCard
        title="Environments in this workspace"
        description="Each one bundles skills, instructions, MCP servers and integrations."
      >
        {loading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : environments.length === 0 ? (
          <div className="flex flex-col items-center rounded-lg border-2 border-dashed border-border p-8 text-center">
            <Server className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">No environments yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create one in workspace settings, under Environments.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {environments.map((env) => (
              <div key={env.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg", getColorClass(env.color))}>
                  {env.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{env.name}</p>
                  {env.description && <p className="text-xs text-muted-foreground truncate">{env.description}</p>}
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {new Date(env.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </span>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export { DangerTab } from "./project-settings-danger";
