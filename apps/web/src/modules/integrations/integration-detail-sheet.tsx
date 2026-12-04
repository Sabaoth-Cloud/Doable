"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Zap, Check, AlertCircle, RefreshCw, Loader2, Unplug } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SCOPE_LABELS } from "@/modules/environments/env-shared";
import {
  categoryLabel as labelFor,
  AUTH_LABELS,
  type CatalogItem,
  type IntegrationAction,
  type NativeConnection,
} from "./use-integration-catalog";
import { IntegrationLogo } from "./integration-card";

const CONNECTION_DOT: Record<string, string> = { active: "bg-success", error: "bg-danger" };

interface IntegrationDetailSheetProps {
  item: CatalogItem | null;
  connections: NativeConnection[];
  open: boolean;
  onClose: () => void;
  onConnect: (item: CatalogItem) => void;
  onDisconnect: (connectionId: string) => Promise<void>;
  onTestConnection: (connectionId: string) => Promise<{ valid: boolean; message?: string; error?: string }>;
  onGetActions: (integrationId: string) => Promise<IntegrationAction[]>;
}

export function IntegrationDetailSheet({
  item,
  connections,
  open,
  onClose,
  onConnect,
  onDisconnect,
  onTestConnection,
  onGetActions,
}: IntegrationDetailSheetProps) {
  const [actions, setActions] = useState<IntegrationAction[]>([]);
  const [loadingActions, setLoadingActions] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [result, setResult] = useState<{ id: string; ok: boolean; message: string } | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState<string | null>(null);

  useEffect(() => {
    if (!item || !open) {
      setActions([]);
      return;
    }
    let cancelled = false;
    setLoadingActions(true);
    onGetActions(item.id)
      .then((data) => { if (!cancelled) setActions(data); })
      .catch(() => { if (!cancelled) setActions([]); })
      .finally(() => { if (!cancelled) setLoadingActions(false); });
    return () => { cancelled = true; };
  }, [item?.id, open, onGetActions]);

  useEffect(() => {
    if (!open) {
      setResult(null);
      setConfirmDisconnect(null);
    }
  }, [open]);

  const handleTest = useCallback(async (connectionId: string) => {
    setTestingId(connectionId);
    setResult(null);
    try {
      const r = await onTestConnection(connectionId);
      setResult({ id: connectionId, ok: r.valid, message: r.valid ? r.message || "Connection is working." : r.error || "Couldn't connect." });
    } catch (err) {
      setResult({ id: connectionId, ok: false, message: err instanceof Error ? err.message : "Couldn't run the test. Try again." });
    } finally {
      setTestingId(null);
    }
  }, [onTestConnection]);

  const handleDisconnect = useCallback(async (connectionId: string) => {
    if (confirmDisconnect !== connectionId) {
      setConfirmDisconnect(connectionId);
      return;
    }
    setConfirmDisconnect(null);
    try {
      await onDisconnect(connectionId);
    } catch (err) {
      setResult({ id: connectionId, ok: false, message: err instanceof Error ? err.message : "Couldn't disconnect. Try again." });
    }
  }, [confirmDisconnect, onDisconnect]);

  if (!item) return null;

  const itemConnections = connections.filter((c) => c.integrationId === item.id);
  const categoryLabel = labelFor(item.category);
  const authLabel = AUTH_LABELS[item.authType] ?? item.authType;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent
        aria-labelledby="integration-sheet-title"
        className="fixed inset-y-0 right-0 flex h-full max-w-md flex-col space-y-0 rounded-none border-y-0 border-r-0 border-l border-border p-0"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div className="flex min-w-0 items-start gap-3">
            <IntegrationLogo item={item} size="lg" />
            <div className="min-w-0">
              <DialogTitle id="integration-sheet-title" className="truncate text-base">{item.displayName}</DialogTitle>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="px-2 py-0.5 text-[10px] font-medium">{categoryLabel}</Badge>
                <span className="text-xs text-muted-foreground">{authLabel}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="shrink-0 rounded-md p-1.5 transition-colors hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          <div className="border-b border-border p-5">
            <p className="text-sm leading-relaxed text-muted-foreground">{item.description || "No description yet."}</p>
          </div>

          {itemConnections.length > 0 && (
            <div className="border-b border-border p-5">
              <h3 className="mb-3 text-xs font-semibold text-muted-foreground">Connections</h3>
              <div className="space-y-2">
                {itemConnections.map((conn) => {
                  const shown = result?.id === conn.id ? result : null;
                  return (
                    <div key={conn.id} className="rounded-lg border border-border p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span aria-hidden className={cn("h-2 w-2 shrink-0 rounded-full", CONNECTION_DOT[conn.status] ?? "bg-muted-foreground/40")} />
                          <span className="truncate text-sm font-medium text-foreground">{conn.displayName || "Connection"}</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">{SCOPE_LABELS[conn.scope] ?? conn.scope}</span>
                      </div>

                      {conn.errorMessage && !shown && (
                        <div className="mb-2 flex items-center gap-1.5 text-xs text-danger">
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span className="truncate">{conn.errorMessage}</span>
                        </div>
                      )}

                      {shown && (
                        <div
                          role={shown.ok ? "status" : "alert"}
                          className={cn("mb-2 flex items-center gap-1.5 rounded-md px-2 py-1 text-xs", shown.ok ? "bg-success/10 text-success" : "bg-danger/10 text-danger")}
                        >
                          {shown.ok ? <Check className="h-3 w-3 shrink-0" /> : <AlertCircle className="h-3 w-3 shrink-0" />}
                          {shown.message}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => void handleTest(conn.id)}
                          disabled={testingId === conn.id}
                          className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                        >
                          {testingId === conn.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                          Test
                        </button>
                        <button
                          onClick={() => void handleDisconnect(conn.id)}
                          onBlur={() => setConfirmDisconnect(null)}
                          className={cn(
                            "flex items-center gap-1 text-xs transition-colors",
                            confirmDisconnect === conn.id ? "font-medium text-danger" : "text-muted-foreground hover:text-danger",
                          )}
                        >
                          <Unplug className="h-3 w-3" />
                          {confirmDisconnect === conn.id ? "Confirm disconnect" : "Disconnect"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="p-5">
            <h3 className="mb-3 text-xs font-semibold text-muted-foreground">
              Actions{!loadingActions && actions.length > 0 && ` (${actions.length})`}
            </h3>
            {loadingActions ? (
              <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading actions
              </div>
            ) : actions.length === 0 ? (
              <p className="py-2 text-xs text-muted-foreground">No actions listed for this integration yet.</p>
            ) : (
              <div className="space-y-1.5">
                {actions.map((action) => (
                  <div key={action.name} className="flex items-start gap-2 rounded-lg bg-muted/40 px-2.5 py-2">
                    <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground">{action.displayName}</p>
                      {action.description && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{action.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-border p-4">
          {item.connected ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs text-success">
                <Check className="h-3.5 w-3.5" />
                Connected
              </span>
              <Button variant="outline" size="sm" onClick={() => onConnect(item)} className="text-xs">
                Add another connection
              </Button>
            </div>
          ) : (
            <Button className="w-full" size="sm" onClick={() => onConnect(item)}>
              Connect {item.displayName}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
