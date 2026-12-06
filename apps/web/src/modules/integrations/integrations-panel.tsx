"use client";

import { useState, useCallback } from "react";
import { Plug, Plus, RefreshCw, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIntegrations, type CreateIntegrationPayload, type CustomIntegration } from "./use-integrations";
import { AddIntegrationForm } from "./add-integration-form";
import { IntegrationCatalog } from "./integration-catalog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { CustomCard, ScopeSection } from "./integrations-panel-cards";

interface IntegrationsPanelProps {
  workspaceId: string;
  projectId?: string;
  variant?: "panel" | "settings";
}

export function IntegrationsPanel({ workspaceId, projectId, variant = "panel" }: IntegrationsPanelProps) {
  const {
    workspaceIntegrations,
    projectIntegrations,
    userIntegrations,
    loading,
    error,
    refresh,
    createIntegration,
    testIntegration,
    deleteIntegration,
    isAdmin,
  } = useIntegrations(workspaceId);

  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleCreate = useCallback(
    async (payload: CreateIntegrationPayload) => {
      await createIntegration(payload);
      setShowForm(false);
    },
    [createIntegration],
  );

  const appIntegrations = projectId ? projectIntegrations.filter((i) => i.project_id === projectId) : projectIntegrations;
  const totalCustom = workspaceIntegrations.length + appIntegrations.length + userIntegrations.length;
  const isSettings = variant === "settings";

  const renderCards = (items: CustomIntegration[], readOnly = false) =>
    items.map((integration) => (
      <CustomCard
        key={integration.id}
        integration={integration}
        expanded={expandedId === integration.id}
        readOnly={readOnly}
        onToggle={() => setExpandedId((prev) => (prev === integration.id ? null : integration.id))}
        onTest={() => testIntegration(integration.id)}
        onDelete={() => deleteIntegration(integration.id)}
      />
    ));

  const actions = (
    <div className="flex items-center gap-1">
      <button
        onClick={() => void refresh()}
        aria-label="Refresh integrations"
        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
      </button>
      <button
        onClick={() => setShowForm(true)}
        className="flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <Plus className="h-3.5 w-3.5" />
        Add connector
      </button>
    </div>
  );

  return (
    <div className={cn("flex flex-col", !isSettings && "h-full")}>
      {!isSettings && (
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Plug className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold text-foreground">Integrations</h3>
          </div>
          {actions}
        </div>
      )}

      <div className={cn("flex-1", !isSettings && "overflow-auto p-3")}>
        <IntegrationCatalog workspaceId={workspaceId} projectId={projectId} />

        <div className="my-5 border-t border-border" />

        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-foreground">Custom MCP connectors</h4>
            <p className="text-xs text-muted-foreground">Your own MCP servers, for services not in the list above.</p>
          </div>
          {isSettings && actions}
        </div>

        {error && (
          <div role="alert" className="mb-2 flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </div>
        )}

        {loading && totalCustom === 0 ? (
          <div className="flex h-24 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading connectors
          </div>
        ) : totalCustom === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center">
            <p className="text-sm text-muted-foreground">No custom connectors yet.</p>
          </div>
        ) : (
          <div className="space-y-1">
            {workspaceIntegrations.length > 0 && (
              <ScopeSection label="Everyone in this workspace" count={workspaceIntegrations.length}>
                {renderCards(workspaceIntegrations, !isAdmin)}
              </ScopeSection>
            )}
            {appIntegrations.length > 0 && (
              <ScopeSection label={projectId ? "Everyone on this app" : "App connectors"} count={appIntegrations.length}>
                {renderCards(appIntegrations)}
              </ScopeSection>
            )}
            {userIntegrations.length > 0 && (
              <ScopeSection label="Only me" count={userIntegrations.length}>
                {renderCards(userIntegrations)}
              </ScopeSection>
            )}
          </div>
        )}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto p-0">
          <AddIntegrationForm
            isAdmin={isAdmin}
            projectId={projectId}
            onCreate={handleCreate}
            onCancel={() => setShowForm(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
