"use client";

import { useState, useEffect, useCallback } from "react";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiGetProject, type ApiProject } from "@/lib/api";
import { McpPanel } from "@/modules/settings/components/mcp-panel";
import { SkillsRulesPanel } from "@/modules/settings/components/skills-rules-panel";
import { ToastContainer } from "@/components/ui/toast-container";
import { useToasts } from "@/hooks/use-toasts";
import {
  type Tab,
  TABS,
  SectionCard,
  SettingsLoadingSkeleton,
} from "./project-settings-shared";
import { GeneralTab, IntegrationsPanelWrapper } from "./project-settings-general";
import { ContextFilesTab } from "./project-settings-context";
import { DomainTab } from "./project-settings-domain";
import { EnvironmentsTab, DangerTab } from "./project-settings-tabs";
import { SecurityTab } from "./project-settings-security";
import { DatabaseTab } from "@/modules/settings/database/database-tab";
import { DoableAiTab } from "./project-settings-doable-ai";

// ─── Main Component ─────────────────────────────────────────

interface ProjectSettingsProps {
  projectId: string;
}

export function ProjectSettings({ projectId }: ProjectSettingsProps) {
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "general";
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    const validTabs: Tab[] = ["general", "integrations", "mcp", "skills", "context", "doable-ai", "security", "domain", "environments", "database", "danger"];
    return validTabs.includes(tab as Tab) ? (tab as Tab) : "general";
  });
  const [project, setProject] = useState<ApiProject | null>(null);
  const [loading, setLoading] = useState(true);
  const { toasts, addToast, dismissToast } = useToasts();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    apiGetProject(projectId)
      .then(({ data }) => {
        if (!cancelled) {
          setProject(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          addToast("error", err instanceof Error ? err.message : "Couldn't load this app.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, addToast]);

  if (loading) {
    return <SettingsLoadingSkeleton />;
  }

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <AlertTriangle className="mb-3 h-10 w-10 text-muted-foreground" />
        <p className="text-lg font-medium text-foreground">App not found</p>
        <p className="mt-1 text-sm text-muted-foreground">
          It may have been deleted, or you don&apos;t have access to it.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Tab Navigation */}
      <nav aria-label="App settings sections" className="flex overflow-x-auto border-b border-border">
        {TABS.map((tab) => {
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "page" : undefined}
              className={cn(
                "-mb-px shrink-0 whitespace-nowrap border-b-2 px-2 py-2.5 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Tab Content */}
      {activeTab === "general" && (
        <GeneralTab
          project={project}
          onUpdate={(updated) => setProject(updated)}
          addToast={addToast}
        />
      )}
      {activeTab === "integrations" && (
        <IntegrationsPanelWrapper projectId={projectId} workspaceId={project.workspace_id} />
      )}
      {activeTab === "mcp" && project.workspace_id && (
        <SectionCard title="MCP servers" description="Connect Model Context Protocol servers to give the AI more tools. Every app in this workspace can use them.">
          <McpPanel workspaceId={project.workspace_id} />
        </SectionCard>
      )}
      {activeTab === "skills" && project.workspace_id && (
        <SectionCard title="Skills and rules" description="Reusable instructions that shape how the AI builds. They apply to every app in this workspace.">
          <SkillsRulesPanel workspaceId={project.workspace_id} />
        </SectionCard>
      )}
      {activeTab === "context" && (
        <ContextFilesTab projectId={projectId} addToast={addToast} />
      )}
      {activeTab === "doable-ai" && project.workspace_id && (
        <DoableAiTab
          projectId={projectId}
          workspaceId={project.workspace_id}
          addToast={addToast}
        />
      )}
      {activeTab === "security" && (
        <SecurityTab projectId={projectId} addToast={addToast} />
      )}
      {activeTab === "domain" && (
        <DomainTab project={project} addToast={addToast} />
      )}
      {activeTab === "environments" && (
        <EnvironmentsTab project={project} addToast={addToast} />
      )}
      {activeTab === "database" && (
        <DatabaseTab projectId={projectId} />
      )}
      {activeTab === "danger" && (
        <DangerTab project={project} addToast={addToast} />
      )}
    </div>
  );
}
