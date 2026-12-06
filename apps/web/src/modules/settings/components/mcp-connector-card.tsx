"use client";

import { useState, useCallback } from "react";
import {
  Trash2,
  Loader2,
  Check,
  X,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Wrench,
  Globe,
  Terminal,
  Radio,
  Power,
  PowerOff,
  Zap,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SCOPE_LABELS } from "@/modules/environments/env-shared";
import {
  TRANSPORT_LABELS,
  type McpConnector,
  type McpTool,
  type TestResult,
} from "../hooks/use-mcp-connectors";

const AUTH_LABELS: Record<string, string> = { none: "None", bearer_token: "Bearer token", api_key: "API key", oauth2: "OAuth" };

// ─── Status Dot ─────────────────────────────────────────────

export function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: "bg-success",
    connecting: "bg-warning",
    error: "bg-danger",
    inactive: "bg-muted-foreground/40",
  };
  const labels: Record<string, string> = { active: "Active", connecting: "Connecting", error: "Error", inactive: "Off" };
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-muted-foreground">
      <span aria-hidden className={cn("h-2 w-2 rounded-full", colors[status] ?? colors.inactive)} />
      {labels[status] ?? status}
    </span>
  );
}

// ─── Transport Badge ────────────────────────────────────────

export function TransportBadge({ type }: { type: McpConnector["transport_type"] }) {
  const label = TRANSPORT_LABELS[type];
  const Icon = type === "stdio" ? Terminal : type === "http_sse" ? Radio : Globe;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
      <Icon className="h-2.5 w-2.5" />
      {label.label}
    </span>
  );
}

// ─── Connector Card ─────────────────────────────────────────

export function ConnectorCard({
  connector,
  expanded,
  onToggle,
  onTest,
  onToggleActive,
  onDelete,
  onReconnect,
}: {
  connector: McpConnector;
  expanded: boolean;
  onToggle: () => void;
  onTest: () => Promise<TestResult>;
  onToggleActive: () => Promise<void>;
  onDelete: () => Promise<void>;
  /** Re-run OAuth in place (only meaningful for oauth2 connectors). */
  onReconnect?: () => void;
}) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const capTools = connector.capabilities_cache
    ? (connector.capabilities_cache as { tools?: { count?: number; list?: McpTool[] } }).tools
    : undefined;
  const toolCount = capTools?.count ?? 0;
  const toolList = capTools?.list ?? [];

  // Built-in apps are server-managed stdio connectors (users can only create
  // streamable_http / http_sse). For built-ins we hide the Args detail and the
  // Delete control — those remain available for user-added / custom servers.
  const isBuiltin = connector.transport_type === "stdio";

  const handleTest = useCallback(async () => {
    setTesting(true);
    setTestResult(null);
    const result = await onTest();
    setTestResult(
      result.success
        ? { ok: true, message: `Connected. ${result.toolCount} ${result.toolCount === 1 ? "tool" : "tools"} found.` }
        : { ok: false, message: result.error ?? "Couldn't connect to this server." },
    );
    setTesting(false);
  }, [onTest]);

  const runAction = useCallback(async (action: () => Promise<void>, failure: string) => {
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : failure);
    }
  }, []);

  const handleToggleActive = useCallback(async () => {
    setToggling(true);
    await runAction(onToggleActive, "Couldn't change this server.");
    setToggling(false);
  }, [onToggleActive, runAction]);

  const handleDelete = useCallback(() => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setConfirmDelete(false);
    void runAction(onDelete, "Couldn't delete this server.");
  }, [confirmDelete, onDelete, runAction]);

  return (
    <div className="rounded-xl border border-border bg-card transition-colors">
      {/* Header */}
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-muted/30"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          {connector.transport_type === "stdio" ? (
            <Terminal className="h-5 w-5" />
          ) : connector.transport_type === "http_sse" ? (
            <Radio className="h-5 w-5" />
          ) : (
            <Globe className="h-5 w-5" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate text-sm font-semibold text-foreground">{connector.name}</h3>
            <StatusDot status={connector.status} />
            <TransportBadge type={connector.transport_type} />
            {toolCount > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                <Wrench className="h-2.5 w-2.5" />
                {toolCount} {toolCount === 1 ? "tool" : "tools"}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {connector.transport_type === "stdio"
              ? connector.server_command
              : connector.server_url}
          </p>
        </div>
        <div className="shrink-0 pt-0.5">
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {/* Expanded details */}
      {expanded && (
        <div className="border-t border-border">
          {connector.description && (
            <div className="border-b border-border px-4 py-3">
              <p className="text-xs text-muted-foreground">{connector.description}</p>
            </div>
          )}

          <div className="space-y-2 border-b border-border px-4 py-3">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-xs text-foreground">
              <span className="text-muted-foreground font-medium">Transport</span>
              <span>{TRANSPORT_LABELS[connector.transport_type].label}</span>
              {connector.server_url && (
                <>
                  <span className="text-muted-foreground font-medium">URL</span>
                  <span className="font-mono truncate">{connector.server_url}</span>
                </>
              )}
              {connector.server_command && (
                <>
                  <span className="text-muted-foreground font-medium">Command</span>
                  <span className="font-mono truncate">{connector.server_command}</span>
                </>
              )}
              {!isBuiltin && Array.isArray(connector.server_args) && connector.server_args.length > 0 && (
                <>
                  <span className="text-muted-foreground font-medium">Args</span>
                  <span className="font-mono truncate">{connector.server_args.join(", ")}</span>
                </>
              )}
              <span className="text-muted-foreground font-medium">Auth</span>
              <span>{AUTH_LABELS[connector.auth_type] ?? connector.auth_type}</span>
              <span className="text-muted-foreground font-medium">Scope</span>
              <span>{SCOPE_LABELS[connector.scope] ?? connector.scope}</span>
            </div>
          </div>

          {toolList.length > 0 && (
            <div className="border-b border-border px-4 py-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Wrench className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground">
                  Tools ({toolCount})
                </span>
              </div>
              <div className="grid gap-1">
                {toolList.map((tool) => (
                  <div key={tool.name} className="flex items-start gap-2 text-xs">
                    <code className="shrink-0 rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                      {tool.name}
                    </code>
                    {tool.description && (
                      <span className="text-muted-foreground truncate">{tool.description}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {connector.error_message && (
            <div
              className={cn(
                "flex items-center gap-1.5 border-b border-border px-4 py-2.5 text-xs",
                connector.status === "error"
                  ? "bg-danger/10 text-danger"
                  : "text-muted-foreground",
              )}
            >
              {connector.status === "error" && (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              {connector.error_message}
            </div>
          )}

          {actionError && (
            <div role="alert" className="flex items-center gap-1.5 border-b border-border bg-danger/10 px-4 py-2.5 text-xs text-danger">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {actionError}
            </div>
          )}

          {testResult && (
            <div
              role="status"
              className={cn(
                "flex items-center gap-1.5 border-b border-border px-4 py-2.5 text-xs",
                testResult.ok ? "bg-success/10 text-success" : "bg-danger/10 text-danger",
              )}
            >
              {testResult.ok ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              )}
              {testResult.message}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {connector.auth_type === "oauth2" && onReconnect && (
                <button
                  onClick={() => onReconnect()}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  title="Sign in to this server again. Keeps the same server and name."
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Reconnect
                </button>
              )}
              <button
                onClick={() => void handleTest()}
                disabled={testing}
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40"
              >
                {testing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Zap className="h-3.5 w-3.5" />
                )}
                Test connection
              </button>
              <button
                onClick={() => void handleToggleActive()}
                disabled={toggling}
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40"
              >
                {connector.status === "active" || connector.status === "connecting" ? (
                  <>
                    <PowerOff className="h-3.5 w-3.5" />
                    Deactivate
                  </>
                ) : (
                  <>
                    <Power className="h-3.5 w-3.5" />
                    Activate
                  </>
                )}
              </button>
            </div>
            {!isBuiltin && (
              <button
                onClick={handleDelete}
                onBlur={() => setConfirmDelete(false)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                  confirmDelete
                    ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    : "text-muted-foreground hover:bg-danger/10 hover:text-danger",
                )}
              >
                {confirmDelete ? (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    Confirm delete
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
