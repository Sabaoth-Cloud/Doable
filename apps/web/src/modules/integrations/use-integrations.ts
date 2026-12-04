"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import type { WorkspaceRole } from "@doable/shared";

// ─── Types ──────────────────────────────────────────────────

export interface IntegrationTool {
  name: string;
  description: string;
}

export interface CustomIntegration {
  id: string;
  name: string;
  transport_type: "streamable_http" | "http_sse" | "stdio";
  scope: "workspace" | "project" | "user";
  project_id?: string | null;
  status: "active" | "error" | "inactive";
  error_message?: string;
  server_url?: string;
  server_command?: string;
  auth_type: "none" | "api_key" | "bearer_token";
  tools?: IntegrationTool[];
  created_at: string;
  updated_at: string;
}

export interface CreateIntegrationPayload {
  name: string;
  transportType: "streamable_http" | "http_sse" | "stdio";
  scope: "workspace" | "project" | "user";
  serverUrl?: string;
  serverCommand?: string;
  authType: "none" | "api_key" | "bearer_token";
  projectId?: string;
  credentials?: Record<string, string>;
}

// ─── Transport Labels ───────────────────────────────────────

export const TRANSPORT_LABELS: Record<CustomIntegration["transport_type"], { friendly: string; technical: string }> = {
  streamable_http: { friendly: "Web service", technical: "HTTP streaming" },
  http_sse: { friendly: "Web service", technical: "HTTP SSE" },
  // stdio kept for display of existing builtin connectors but hidden from the
  // "add" form: user-created stdio connectors are blocked server-side.
  stdio: { friendly: "Built-in", technical: "managed" },
};

export type { WorkspaceRole } from "@doable/shared";

// ─── Hook ───────────────────────────────────────────────────

export function useIntegrations(workspaceId: string) {
  const [integrations, setIntegrations] = useState<CustomIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [role, setRole] = useState<WorkspaceRole | null>(null);

  const refresh = useCallback(async () => {
    if (!workspaceId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const json = await apiFetch<{ data: CustomIntegration[]; role?: WorkspaceRole }>(
        `/workspaces/${workspaceId}/connectors`
      );
      setIntegrations(json.data);
      if (json.role) setRole(json.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load connectors.");
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createIntegration = useCallback(
    async (payload: CreateIntegrationPayload) => {
      await apiFetch(`/workspaces/${workspaceId}/connectors`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      await refresh();
    },
    [workspaceId, refresh]
  );

  const deleteIntegration = useCallback(
    async (integrationId: string) => {
      await apiFetch(`/workspaces/${workspaceId}/connectors/${integrationId}`, {
        method: "DELETE",
      });
      await refresh();
    },
    [workspaceId, refresh]
  );

  const testIntegration = useCallback(
    async (integrationId: string): Promise<{ success: boolean; error?: string; toolCount?: number }> => {
      try {
        const json = await apiFetch<{ data: { success: boolean; error?: string; toolCount?: number } }>(
          `/workspaces/${workspaceId}/connectors/${integrationId}/test`,
          { method: "POST" }
        );
        await refresh();
        return json.data;
      } catch (err) {
        return { success: false, error: err instanceof Error ? err.message : "Couldn't run the test. Try again." };
      }
    },
    [workspaceId, refresh]
  );

  const workspaceIntegrations = integrations.filter((i) => i.scope === "workspace");
  const projectIntegrations = integrations.filter((i) => i.scope === "project");
  const userIntegrations = integrations.filter((i) => i.scope === "user");

  const isAdmin = role === "owner" || role === "admin";

  return {
    integrations,
    workspaceIntegrations,
    projectIntegrations,
    userIntegrations,
    loading,
    error,
    role,
    isAdmin,
    refresh,
    createIntegration,
    deleteIntegration,
    testIntegration,
  };
}
