"use client";

import { useState, useCallback } from "react";
import {
  Trash2,
  RefreshCw,
  Check,
  AlertCircle,
  Wrench,
  ChevronDown,
  ChevronRight,
  Loader2,
  Globe,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  TRANSPORT_LABELS,
  type CustomIntegration,
} from "./use-integrations";

const STATUS = {
  active: { dot: "bg-success", label: "Active" },
  error: { dot: "bg-danger", label: "Error" },
  inactive: { dot: "bg-muted-foreground/40", label: "Off" },
} as const;

function StatusDot({ status }: { status: CustomIntegration["status"] }) {
  const s = STATUS[status] ?? STATUS.inactive;
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-muted-foreground">
      <span aria-hidden className={cn("h-2 w-2 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

// ─── Custom Integration Card ────────────────────────────────

export type TestOutcome = { success: boolean; error?: string; toolCount?: number };

export function CustomCard({
  integration,
  expanded,
  onToggle,
  onTest,
  onDelete,
  readOnly = false,
}: {
  integration: CustomIntegration;
  expanded: boolean;
  onToggle: () => void;
  onTest: () => Promise<TestOutcome>;
  onDelete: () => Promise<void>;
  readOnly?: boolean;
}) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const transport = TRANSPORT_LABELS[integration.transport_type];
  const toolCount = (integration.tools ?? []).length;

  const handleTest = useCallback(async () => {
    setTesting(true);
    setTestResult(null);
    const result = await onTest();
    const count = result.toolCount ?? 0;
    setTestResult(
      result.success
        ? { ok: true, message: `Connected. ${count} ${count === 1 ? "capability" : "capabilities"} found.` }
        : { ok: false, message: result.error ?? "Couldn't connect to this service." },
    );
    setTesting(false);
  }, [onTest]);

  const handleDelete = useCallback(async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setConfirmDelete(false);
    setDeleteError(null);
    try {
      await onDelete();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Couldn't remove this integration. Try again.");
    }
  }, [confirmDelete, onDelete]);

  return (
    <div className="rounded-xl border border-border bg-card transition-colors">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-muted/30"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          {integration.transport_type === "stdio" ? <Terminal className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate text-sm font-semibold text-foreground">{integration.name}</h3>
            <StatusDot status={integration.status} />
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {transport.friendly} ({transport.technical})
            {toolCount > 0 && `, ${toolCount} ${toolCount === 1 ? "capability" : "capabilities"}`}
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

      {expanded && (
        <div className="border-t border-border">
          {toolCount > 0 ? (
            <div className="border-b border-border px-4 py-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Capabilities</p>
              <div className="space-y-1.5">
                {(integration.tools ?? []).map((tool) => (
                  <div key={tool.name} className="flex items-start gap-2 rounded-lg bg-muted/40 px-2.5 py-1.5">
                    <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{tool.name}</p>
                      {tool.description && (
                        <p className="line-clamp-1 text-xs text-muted-foreground">{tool.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="border-b border-border px-4 py-3">
              <p className="text-xs text-muted-foreground">
                No capabilities found yet. Test the connection to see what it offers.
              </p>
            </div>
          )}

          {integration.error_message && (
            <div
              className={cn(
                "flex items-center gap-1.5 border-b border-border px-4 py-2.5 text-xs",
                integration.status === "error" ? "bg-danger/10 text-danger" : "text-muted-foreground",
              )}
            >
              {integration.status === "error" && <AlertCircle className="h-3.5 w-3.5 shrink-0" />}
              {integration.error_message}
            </div>
          )}

          {deleteError && (
            <div role="alert" className="flex items-center gap-1.5 border-b border-border bg-danger/10 px-4 py-2.5 text-xs text-danger">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {deleteError}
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
              {testResult.ok ? <Check className="h-3.5 w-3.5 shrink-0" /> : <AlertCircle className="h-3.5 w-3.5 shrink-0" />}
              {testResult.message}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <button
              onClick={() => void handleTest()}
              disabled={testing}
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Test connection
            </button>
            {!readOnly && (
              <button
                onClick={() => void handleDelete()}
                onBlur={() => setConfirmDelete(false)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                  confirmDelete
                    ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    : "text-muted-foreground hover:bg-danger/10 hover:text-danger",
                )}
              >
                {confirmDelete ? <AlertCircle className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                {confirmDelete ? "Confirm remove" : "Remove"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Scope Section ──────────────────────────────────────────

export function ScopeSection({
  label,
  count,
  children,
}: {
  label: string;
  count: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-1 py-2 text-left"
      >
        {open ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
        <span className="text-xs font-semibold text-muted-foreground">{label}</span>
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">{count}</span>
      </button>
      {open && <div className="space-y-2 pb-3">{children}</div>}
    </div>
  );
}
