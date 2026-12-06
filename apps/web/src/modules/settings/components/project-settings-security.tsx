"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Key,
  Gauge,
  Save,
  Loader2,
  RotateCcw,
  Infinity,
  ChevronDown,
  ChevronRight,
  Shield,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  Globe,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiFetch } from "@/lib/api-core";
import { SectionCard } from "./project-settings-shared";

// ═══════════════════════════════════════════════════════════════
// SECURITY TAB: API keys and rate limiting
// ═══════════════════════════════════════════════════════════════

interface ApiKeyEntry {
  id: string;
  key_prefix: string;
  tier: "client" | "server";
  label: string | null;
  allowed_tools: string[] | null;
  allowed_origins: string[] | null;
  created_at: string;
  last_used_at: string | null;
}

interface ConnectorSettings {
  rateLimitPerMinute: number | null;
}

// ─── Collapsible Section ────────────────────────────────────

function CollapsibleSection({
  title,
  description,
  icon: Icon,
  defaultOpen = false,
  children,
}: {
  title: string;
  description?: string;
  icon: React.ElementType;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-muted/30 sm:p-5"
      >
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {description && (
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {open ? (
          <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
        )}
      </button>
      {open && <div className="border-t border-border px-4 pb-4 pt-4 sm:px-5 sm:pb-5">{children}</div>}
    </div>
  );
}

// ─── API Keys Section ───────────────────────────────────────

function ApiKeysSection({
  projectId,
  addToast,
}: {
  projectId: string;
  addToast: (type: "success" | "error", msg: string) => void;
}) {
  const [keys, setKeys] = useState<ApiKeyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadKeys = useCallback(async () => {
    try {
      const { keys: data } = await apiFetch<{ keys: ApiKeyEntry[] }>(
        `/projects/${projectId}/api-keys`
      );
      setKeys(data);
    } catch {
      addToast("error", "Couldn't load API keys.");
    } finally {
      setLoading(false);
    }
  }, [projectId, addToast]);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  const handleCreate = async (tier: "client" | "server") => {
    setCreating(true);
    try {
      const result = await apiFetch<{ key: string; prefix: string; tier: string }>(
        `/projects/${projectId}/api-keys`,
        {
          method: "POST",
          body: JSON.stringify({ tier, label: `Manual ${tier} key` }),
        }
      );
      setNewKeyValue(result.key);
      await loadKeys();
      addToast("success", "Key created. Copy it now: it won't be shown again.");
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Couldn't create the key.");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (keyId: string) => {
    if (!window.confirm("Revoke this key? Anything using it stops working right away.")) return;
    try {
      await apiFetch(`/projects/${projectId}/api-keys/${keyId}`, { method: "DELETE" });
      setKeys((prev) => prev.filter((k) => k.id !== keyId));
      addToast("success", "Key revoked.");
    } catch {
      addToast("error", "Couldn't revoke the key.");
    }
  };

  const handleCopy = async () => {
    if (!newKeyValue) return;
    try {
      await navigator.clipboard.writeText(newKeyValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast("error", "Couldn't copy. Select the key and copy it instead.");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Newly created key (show once) */}
      {newKeyValue && (
        <div className="rounded-lg border border-warning/40 bg-warning/10 p-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-warning">Copy this key now. You won&apos;t see it again.</p>
              <div className="mt-2 flex items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded bg-muted px-3 py-1.5 font-mono text-xs text-foreground">
                  {newKeyValue}
                </code>
                <button
                  onClick={() => void handleCopy()}
                  aria-label="Copy key"
                  className="shrink-0 rounded-md border border-border p-2 text-foreground hover:bg-muted"
                >
                  {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <button
                onClick={() => setNewKeyValue(null)}
                className="mt-2 text-xs text-muted-foreground hover:text-foreground"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing keys */}
      {keys.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <Key className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-2 text-sm text-muted-foreground">
            No keys yet. Doth creates one the first time you publish, or
            you can create one below.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {keys.map((k) => (
            <div key={k.id} className="rounded-lg border border-border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="font-mono text-sm text-foreground">{k.key_prefix}...</code>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium",
                        k.tier === "server"
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {k.tier === "server" ? "Server" : "Browser"}
                    </span>
                  </div>
                  {k.label && (
                    <p className="mt-1 text-xs text-muted-foreground">{k.label}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    {k.allowed_tools && (
                      <span className="flex items-center gap-1">
                        <Wrench className="h-3 w-3" />
                        {k.allowed_tools.length} tool{k.allowed_tools.length !== 1 ? "s" : ""} allowed
                      </span>
                    )}
                    {!k.allowed_tools && (
                      <span className="flex items-center gap-1">
                        <Wrench className="h-3 w-3" />
                        All tools
                      </span>
                    )}
                    {k.allowed_origins && (
                      <span className="flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        <span className="break-all">{k.allowed_origins.join(", ")}</span>
                      </span>
                    )}
                    {!k.allowed_origins && (
                      <span className="flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        Any origin
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Created {new Date(k.created_at).toLocaleDateString()}
                    {k.last_used_at && `. Last used ${new Date(k.last_used_at).toLocaleDateString()}`}
                  </p>
                </div>
                <button
                  onClick={() => void handleRevoke(k.id)}
                  className="shrink-0 rounded-md p-2 text-muted-foreground hover:bg-danger/10 hover:text-danger"
                  aria-label="Revoke key"
                  title="Revoke key"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create buttons */}
      <div className="flex flex-col gap-2 pt-2 sm:flex-row">
        <button
          onClick={() => handleCreate("client")}
          disabled={creating}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Key className="h-4 w-4" />}
          New browser key
        </button>
        <button
          onClick={() => handleCreate("server")}
          disabled={creating}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
        >
          {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Key className="h-4 w-4" />}
          New server key
        </button>
      </div>

      {/* Explanation */}
      <div className="rounded-lg bg-muted/30 p-4 text-xs text-muted-foreground space-y-2">
        <p><strong className="text-foreground">Browser keys</strong> (start with dpk_c_) work only from the sites they are tied to. Up to 600 calls a minute.</p>
        <p><strong className="text-foreground">Server keys</strong> (start with dpk_s_) are for your own backend and skip the site check. Up to 1,200 calls a minute. Keep them secret.</p>
        <p>When you publish, Doth creates a browser key tied to your app&apos;s address.</p>
      </div>
    </div>
  );
}

// ─── Rate Limiting Section ──────────────────────────────────

function RateLimitSection({
  projectId,
  addToast,
}: {
  projectId: string;
  addToast: (type: "success" | "error", msg: string) => void;
}) {
  const [settings, setSettings] = useState<ConnectorSettings>({ rateLimitPerMinute: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState<"default" | "custom" | "disabled">("default");
  const [customValue, setCustomValue] = useState(600);

  useEffect(() => {
    apiFetch<{ data: ConnectorSettings }>(`/projects/${projectId}/connector-settings`)
      .then(({ data }) => {
        setSettings(data);
        if (data.rateLimitPerMinute === null) {
          setMode("default");
        } else if (data.rateLimitPerMinute === 0) {
          setMode("disabled");
        } else {
          setMode("custom");
          setCustomValue(data.rateLimitPerMinute);
        }
      })
      .catch(() => addToast("error", "Couldn't load rate limits."))
      .finally(() => setLoading(false));
  }, [projectId, addToast]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const value = mode === "default" ? null : mode === "disabled" ? 0 : customValue;
      const { data } = await apiFetch<{ data: ConnectorSettings }>(
        `/projects/${projectId}/connector-settings`,
        {
          method: "PUT",
          body: JSON.stringify({ rateLimitPerMinute: value }),
        }
      );
      setSettings(data);
      addToast("success", "Rate limit saved.");
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = (() => {
    const currentDbValue = settings.rateLimitPerMinute;
    const newValue = mode === "default" ? null : mode === "disabled" ? 0 : customValue;
    return currentDbValue !== newValue;
  })();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mode Selection */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-foreground">Calls per minute</p>
        <div className="grid gap-3">
          {/* Default */}
          <button
            type="button"
            onClick={() => setMode("default")}
            aria-pressed={mode === "default"}
            className={cn(
              "flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
              mode === "default"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-muted-foreground/30"
            )}
          >
            <Gauge className={cn("mt-0.5 h-5 w-5 shrink-0", mode === "default" ? "text-primary" : "text-muted-foreground")} />
            <div>
              <p className="text-sm font-medium text-foreground">Default</p>
              <p className="text-xs text-muted-foreground">
                600 a minute in the preview and with browser keys, 1,200 with server keys
              </p>
            </div>
          </button>

          {/* Custom */}
          <button
            type="button"
            onClick={() => setMode("custom")}
            aria-pressed={mode === "custom"}
            className={cn(
              "flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
              mode === "custom"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-muted-foreground/30"
            )}
          >
            <RotateCcw className={cn("mt-0.5 h-5 w-5 shrink-0", mode === "custom" ? "text-primary" : "text-muted-foreground")} />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground">Custom</p>
              <p className="text-xs text-muted-foreground">
                One limit for this app, from 1 to 10,000
              </p>
              {mode === "custom" && (
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    aria-label="Calls per minute"
                    value={customValue}
                    onChange={(e) => setCustomValue(Math.max(1, Math.min(10000, Number(e.target.value) || 1)))}
                    className="w-24 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground"
                  />
                  <span className="text-xs text-muted-foreground">a minute</span>
                </div>
              )}
            </div>
          </button>

          {/* Disabled */}
          <button
            type="button"
            onClick={() => setMode("disabled")}
            aria-pressed={mode === "disabled"}
            className={cn(
              "flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
              mode === "disabled"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-muted-foreground/30"
            )}
          >
            <Infinity className={cn("mt-0.5 h-5 w-5 shrink-0", mode === "disabled" ? "text-primary" : "text-muted-foreground")} />
            <div>
              <p className="text-sm font-medium text-foreground">No limit</p>
              <p className="text-xs text-muted-foreground">
                Use with care. Outside MCP servers may still apply their own limits.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Save Button */}
      {hasChanges && (
        <div className="flex justify-end pt-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main Security Tab ──────────────────────────────────────

export function SecurityTab({
  projectId,
  addToast,
}: {
  projectId: string;
  addToast: (type: "success" | "error", msg: string) => void;
}) {
  return (
    <div className="space-y-4">
      <CollapsibleSection
        title="API keys"
        description="Keys your published app uses to call its tools and integrations."
        icon={Key}
        defaultOpen={true}
      >
        <ApiKeysSection projectId={projectId} addToast={addToast} />
      </CollapsibleSection>

      <CollapsibleSection
        title="Rate limit"
        description="How many tool and integration calls this app can make each minute."
        icon={Gauge}
        defaultOpen={true}
      >
        <RateLimitSection projectId={projectId} addToast={addToast} />
      </CollapsibleSection>
    </div>
  );
}
