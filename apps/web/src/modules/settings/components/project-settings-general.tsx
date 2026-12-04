"use client";

import { useState, useCallback } from "react";
import {
  Eye,
  EyeOff,
  Save,
  Loader2,
  Hash,
  Calendar,
  Clock,
  Link2,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  apiUpdateProject,
  type ApiProject,
} from "@/lib/api";
import { IntegrationsPanel } from "@/modules/integrations/integrations-panel";
import { GitHubSettings } from "@/modules/settings/components/github-settings";
import { useAuth } from "@/hooks/use-auth";
import { getGitHubConnectUrl } from "@/lib/api";
import { SectionCard, InfoItem, publishedUrl } from "./project-settings-shared";

// ═══════════════════════════════════════════════════════════════
// GENERAL TAB
// ═══════════════════════════════════════════════════════════════

export function GeneralTab({
  project,
  onUpdate,
  addToast,
}: {
  project: ApiProject;
  onUpdate: (p: ApiProject) => void;
  addToast: (type: "success" | "error", msg: string) => void;
}) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [visibility, setVisibility] = useState(project.visibility);
  const [saving, setSaving] = useState(false);
  const hasChanges =
    name !== project.name ||
    description !== (project.description ?? "") ||
    visibility !== project.visibility;

  const handleSave = async () => {
    if (!hasChanges || saving) return;
    setSaving(true);
    try {
      const { data } = await apiUpdateProject(project.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        visibility,
      });
      onUpdate(data);
      addToast("success", "Saved.");
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Project Details */}
      <SectionCard title="Details">
        <div className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="settings-name" className="text-sm font-medium text-foreground">
              Name
            </label>
            <input
              id="settings-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My app"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="settings-description" className="text-sm font-medium text-foreground">
              Description
            </label>
            <textarea
              id="settings-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="What this app does, in a sentence"
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Who can open it</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                aria-pressed={visibility === "public"}
                onClick={() => setVisibility("public")}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-4 py-3 text-sm transition-colors flex-1",
                  visibility === "public"
                    ? "border-primary bg-primary/5 text-foreground"
                    : "border-input text-muted-foreground hover:text-foreground"
                )}
              >
                <Eye className="h-4 w-4 shrink-0" />
                <div className="text-left">
                  <div className="font-medium">Anyone with the link</div>
                  <div className="text-xs text-muted-foreground">Anyone signed in to Doth who has the link can open and edit it</div>
                </div>
              </button>
              <button
                type="button"
                aria-pressed={visibility === "private"}
                onClick={() => setVisibility("private")}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-4 py-3 text-sm transition-colors flex-1",
                  visibility === "private"
                    ? "border-primary bg-primary/5 text-foreground"
                    : "border-input text-muted-foreground hover:text-foreground"
                )}
              >
                <EyeOff className="h-4 w-4 shrink-0" />
                <div className="text-left">
                  <div className="font-medium">Private</div>
                  <div className="text-xs text-muted-foreground">Only workspace members and people you invite</div>
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <div className="text-sm text-muted-foreground">
              {hasChanges && "You have unsaved changes"}
            </div>
            <button
              onClick={() => void handleSave()}
              disabled={!hasChanges || saving}
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors",
                hasChanges
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? "Saving" : "Save changes"}
            </button>
          </div>
        </div>
      </SectionCard>

      {/* Project Info */}
      <SectionCard title="About this app">
        <div className="grid gap-4 sm:grid-cols-2">
          <InfoItem
            icon={Hash}
            label="App ID"
            value={project.id}
            mono
          />
          <InfoItem
            icon={Calendar}
            label="Created"
            value={new Date(project.created_at).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          />
          <InfoItem
            icon={Clock}
            label="Last updated"
            value={new Date(project.updated_at).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          />
          <InfoItem
            icon={Link2}
            label="Web address"
            value={publishedUrl(project) ?? "Not published yet"}
            mono={!!publishedUrl(project)}
          />
          <InfoItem
            icon={Shield}
            label="Status"
            value={project.status}
            badge
          />
          <InfoItem
            icon={Eye}
            label="Visibility"
            value={project.visibility}
            badge
          />
        </div>
      </SectionCard>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// INTEGRATIONS TAB
// ═══════════════════════════════════════════════════════════════

export function IntegrationsPanelWrapper({ projectId, workspaceId }: { projectId: string; workspaceId: string }) {
  const { user } = useAuth();

  const handleGitHubConnect = useCallback(() => {
    if (!user?.id) return;
    const returnUrl = `${window.location.origin}/projects/${projectId}/settings?tab=integrations`;
    window.location.href = getGitHubConnectUrl(user.id, returnUrl);
  }, [user, projectId]);

  return (
    <div className="space-y-4">
      <SectionCard
        title="Integrations"
        description="Services and tools this app can use."
      >
        <IntegrationsPanel
          workspaceId={workspaceId}
          projectId={projectId}
          variant="settings"
          onGitHubConnect={handleGitHubConnect}
        />
      </SectionCard>

      <SectionCard
        title="GitHub"
        description="Push this app's code to GitHub, or pull changes back in."
      >
        <GitHubSettings projectId={projectId} />
      </SectionCard>
    </div>
  );
}
