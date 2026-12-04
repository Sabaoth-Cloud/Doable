"use client";

import { useState, useCallback } from "react";
import { Plus, Loader2, RefreshCw, AlertCircle, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useMcpConnectors,
  type McpConnector,
  type CreateConnectorPayload,
} from "../hooks/use-mcp-connectors";
import { ConnectorCard } from "./mcp-connector-card";
import { AddServerForm } from "./mcp-add-server-form";

// ─── Types ──────────────────────────────────────────────────

interface McpPanelProps {
  workspaceId: string;
}

// ─── Main Panel ─────────────────────────────────────────────

export function McpPanel({ workspaceId }: McpPanelProps) {
  const {
    connectors,
    loading,
    error,
    refresh,
    createConnector,
    updateConnector,
    deleteConnector,
    testConnector,
    discoverServer,
    startOAuth,
  } = useMcpConnectors(workspaceId);

  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reconnectError, setReconnectError] = useState<string | null>(null);

  const handleCreated = useCallback(
    async (payload: CreateConnectorPayload) => {
      await createConnector(payload);
      setShowForm(false);
    },
    [createConnector],
  );

  // Re-authenticate an existing OAuth connector IN PLACE (same id + name) so a
  // connector whose token expired can recover without delete + re-add. The
  // backend authorize route accepts an existing connectorId and the callback
  // updates that row's credentials. We re-discover the server's OAuth endpoints
  // (they are not stored on the connector) and reuse the same popup flow as add.
  const handleReconnect = useCallback(
    async (connector: McpConnector) => {
      if (connector.auth_type !== "oauth2" || !connector.server_url) return;
      setReconnectError(null);
      const disc = await discoverServer(connector.server_url);
      const meta = disc.oauthMetadata;
      if (!meta?.authorizationEndpoint || !meta?.tokenEndpoint) {
        setReconnectError(
          disc.error
            ? `Couldn't reconnect ${connector.name}: ${disc.error}`
            : `Couldn't find the sign-in details for ${connector.name}. Check that its server address still works.`,
        );
        return;
      }
      let authorizationUrl: string;
      try {
        authorizationUrl = await startOAuth({
          authorizationEndpoint: meta.authorizationEndpoint,
          tokenEndpoint: meta.tokenEndpoint,
          mcpServerUrl: disc.mcpEndpointUrl ?? connector.server_url,
          scopes: meta.scopesSupported,
          registrationEndpoint: meta.registrationEndpoint,
          connectorId: connector.id,
          connectorName: connector.name,
        });
      } catch (err) {
        setReconnectError(err instanceof Error ? err.message : `Couldn't reconnect ${connector.name}. Try again.`);
        return;
      }
      const width = 600, height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      const popup = window.open(
        authorizationUrl,
        "doable-mcp-oauth",
        `width=${width},height=${height},left=${left},top=${top},popup=1`,
      );
      if (!popup) {
        setReconnectError("Your browser blocked the sign-in window. Allow pop-ups for this site and try again.");
        return;
      }
      let pollTimer: ReturnType<typeof setInterval> | undefined;
      const messageHandler = (ev: MessageEvent) => {
        const data = ev.data;
        if (!data || typeof data !== "object" || data.type !== "doable:mcp-oauth-complete") return;
        window.removeEventListener("message", messageHandler);
        if (pollTimer) clearInterval(pollTimer);
        void refresh();
      };
      window.addEventListener("message", messageHandler);
      pollTimer = setInterval(() => {
        if (popup.closed) {
          if (pollTimer) clearInterval(pollTimer);
          window.removeEventListener("message", messageHandler);
          void refresh();
        }
      }, 500);
    },
    [discoverServer, startOAuth, refresh],
  );

  const activeCount = connectors.filter((c) => c.status === "active").length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {connectors.length} {connectors.length === 1 ? "server" : "servers"}, {activeCount} active
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => void refresh()}
            aria-label="Refresh servers"
            className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" />
            Add server
          </button>
        </div>
      </div>

      {/* Error */}
      {(error || reconnectError) && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {reconnectError ?? error}
        </div>
      )}

      {/* Add form */}
      {showForm && (
        <AddServerForm
          onSubmit={handleCreated}
          onCancel={() => setShowForm(false)}
          onDiscover={discoverServer}
          onStartOAuth={startOAuth}
          onOAuthComplete={refresh}
        />
      )}

      {/* Loading */}
      {loading && connectors.length === 0 && (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading servers
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && connectors.length === 0 && !showForm && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-12 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Terminal className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">No MCP servers yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            A server lets the AI use outside tools, such as a database, an API or a file store.
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-4 flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add a server
          </button>
        </div>
      )}

      {/* Connector list */}
      {connectors.length > 0 && (
        <div className="space-y-2">
          {connectors.map((connector) => (
            <ConnectorCard
              key={connector.id}
              connector={connector}
              expanded={expandedId === connector.id}
              onToggle={() =>
                setExpandedId(expandedId === connector.id ? null : connector.id)
              }
              onTest={() => testConnector(connector.id)}
              onToggleActive={() =>
                updateConnector(connector.id, {
                  status: connector.status === "active" || connector.status === "connecting" ? "inactive" : "active",
                })
              }
              onDelete={() => deleteConnector(connector.id)}
              onReconnect={
                connector.auth_type === "oauth2"
                  ? () => void handleReconnect(connector)
                  : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
