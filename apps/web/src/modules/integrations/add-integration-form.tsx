"use client";

import { useState, useCallback } from "react";
import { Loader2, X, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreateIntegrationPayload } from "./use-integrations";

type TransportType = "streamable_http" | "http_sse";
type AuthType = "none" | "api_key" | "bearer_token";
type ScopeType = "workspace" | "project" | "user";

const FIELD = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:ring-offset-1";
const LABEL = "mb-1.5 block text-xs font-medium text-muted-foreground";

export function AddIntegrationForm({
  isAdmin = false,
  projectId,
  onCreate,
  onCancel,
}: {
  isAdmin?: boolean;
  projectId?: string;
  onCreate: (payload: CreateIntegrationPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [scope, setScope] = useState<ScopeType>(isAdmin ? "workspace" : "user");
  const [transportType, setTransportType] = useState<TransportType>("streamable_http");
  const [serverUrl, setServerUrl] = useState("");
  const [authType, setAuthType] = useState<AuthType>("none");
  const [authCredential, setAuthCredential] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const needsCredential = authType !== "none";
  const canSubmit = name.trim().length > 0 && serverUrl.trim().length > 0 && (!needsCredential || authCredential.trim().length > 0);

  const scopeOptions = [
    ...(isAdmin ? [{ value: "workspace" as const, label: "Everyone", desc: "All workspace members" }] : []),
    ...(projectId ? [{ value: "project" as const, label: "This app", desc: "Everyone on this app" }] : []),
    { value: "user" as const, label: "Only me", desc: "Personal" },
  ];

  const handleSubmit = useCallback(async () => {
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    const credential = authCredential.trim();
    try {
      await onCreate({
        name: name.trim(),
        scope,
        transportType,
        serverUrl: serverUrl.trim(),
        authType,
        projectId: scope === "project" ? projectId : undefined,
        credentials: authType === "api_key" ? { apiKey: credential } : authType === "bearer_token" ? { token: credential } : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add this connector. Try again.");
    } finally {
      setSaving(false);
    }
  }, [canSubmit, name, scope, transportType, serverUrl, authType, authCredential, projectId, onCreate]);

  return (
    <div>
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">New MCP connector</h2>
        <button onClick={onCancel} aria-label="Close" className="rounded-md p-1 transition-colors hover:bg-muted">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-4 p-4">
        <div>
          <label htmlFor="int-name" className={LABEL}>Name</label>
          <input id="int-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Team wiki" className={FIELD} />
        </div>

        <div role="group" aria-labelledby="int-scope-label">
          <p id="int-scope-label" className={LABEL}>Who can use it</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {scopeOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={scope === option.value}
                onClick={() => setScope(option.value)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left transition-colors",
                  scope === option.value ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-input hover:bg-muted/50",
                )}
              >
                <p className="text-xs font-medium text-foreground">{option.label}</p>
                <p className="text-[10px] text-muted-foreground">{option.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="int-url" className={LABEL}>Server address</label>
          <input id="int-url" type="url" value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} placeholder="https://api.example.com/mcp" className={cn(FIELD, "font-mono")} />
        </div>

        <button
          type="button"
          aria-expanded={showAdvanced}
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {showAdvanced ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
          Advanced options
        </button>

        {showAdvanced && (
          <div className="ml-1 space-y-4 border-l-2 border-border pl-4">
            <div>
              <label htmlFor="int-transport" className={LABEL}>Connection type</label>
              <select id="int-transport" value={transportType} onChange={(e) => setTransportType(e.target.value as TransportType)} className={FIELD}>
                <option value="streamable_http">Web service (HTTP streaming)</option>
                <option value="http_sse">Web service (HTTP SSE)</option>
              </select>
            </div>
            <div>
              <label htmlFor="int-auth" className={LABEL}>Sign-in</label>
              <select id="int-auth" value={authType} onChange={(e) => setAuthType(e.target.value as AuthType)} className={FIELD}>
                <option value="none">None</option>
                <option value="api_key">API key</option>
                <option value="bearer_token">Bearer token</option>
              </select>
            </div>
            {needsCredential && (
              <div>
                <label htmlFor="int-credential" className={LABEL}>{authType === "api_key" ? "API key" : "Bearer token"}</label>
                <input id="int-credential" type="password" autoComplete="off" value={authCredential} onChange={(e) => setAuthCredential(e.target.value)} className={cn(FIELD, "font-mono")} />
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2.5 text-xs text-danger">{error}</p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button onClick={onCancel} className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
            Cancel
          </button>
          <button
            onClick={() => void handleSubmit()}
            disabled={saving || !canSubmit}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Add connector
          </button>
        </div>
      </div>
    </div>
  );
}
