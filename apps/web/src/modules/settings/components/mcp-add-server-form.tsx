"use client";

import { useState, useCallback, useRef } from "react";
import {
  Plus,
  Trash2,
  Loader2,
  X,
  AlertCircle,
  Radio,
  Globe,
  Search,
  CheckCircle2,
  Wrench,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  TRANSPORT_LABELS,
  type McpConnector,
  type CreateConnectorPayload,
  type DiscoveryResult,
  type McpTool,
  type OAuthMetadata,
} from "../hooks/use-mcp-connectors";

const AUTH_LABELS: Record<string, string> = { api_key: "API key", bearer_token: "Bearer token", oauth2: "OAuth" };

export function AddServerForm({
  onSubmit,
  onCancel,
  onDiscover,
  onStartOAuth,
  onOAuthComplete,
}: {
  onSubmit: (payload: CreateConnectorPayload) => Promise<void>;
  onCancel: () => void;
  onDiscover?: (url: string) => Promise<DiscoveryResult>;
  onStartOAuth?: (params: {
    authorizationEndpoint: string;
    tokenEndpoint: string;
    mcpServerUrl: string;
    scopes?: string[];
    clientId?: string;
    registrationEndpoint?: string;
    connectorId?: string;
    connectorName?: string;
  }) => Promise<string>;
  onOAuthComplete?: () => void | Promise<void>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [transportType, setTransportType] = useState<McpConnector["transport_type"]>("streamable_http");
  const [serverUrl, setServerUrl] = useState("");
  const [serverCommand, setServerCommand] = useState("");
  const [serverArgs, setServerArgs] = useState("");
  const [authType, setAuthType] = useState<"none" | "api_key" | "bearer_token" | "oauth2">("none");
  const [bearerToken, setBearerToken] = useState("");
  const [apiKeyHeader, setApiKeyHeader] = useState("");
  const [apiKeyValue, setApiKeyValue] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [envPairs, setEnvPairs] = useState<Array<{ key: string; value: string }>>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Discovery state
  const [discovering, setDiscovering] = useState(false);
  const [discoveryResult, setDiscoveryResult] = useState<DiscoveryResult | null>(null);
  const [discoveredUrl, setDiscoveredUrl] = useState("");
  const discoverDebounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  // OAuth popup state
  const [oauthConnecting, setOauthConnecting] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);
  const [oauthConnected, setOauthConnected] = useState(false);
  const [oauthClientId, setOauthClientId] = useState("");

  const isHttp = transportType !== "stdio";

  const addEnvPair = useCallback(() => {
    setEnvPairs((prev) => [...prev, { key: "", value: "" }]);
  }, []);
  const updateEnvPair = useCallback((index: number, field: "key" | "value", value: string) => {
    setEnvPairs((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  }, []);
  const removeEnvPair = useCallback((index: number) => {
    setEnvPairs((prev) => prev.filter((_, i) => i !== index));
  }, []);

  /** Trigger discovery when user enters a URL */
  const handleUrlChange = useCallback((value: string) => {
    setServerUrl(value);
    setError(null);

    // Auto-discover for HTTP transports
    if (!onDiscover || transportType === "stdio") return;

    // Clear pending debounce
    if (discoverDebounce.current) clearTimeout(discoverDebounce.current);
    setDiscoveryResult(null);

    // Validate URL before probing
    try {
      new URL(value);
    } catch {
      return; // Not a valid URL yet
    }

    // Debounce the discovery call
    discoverDebounce.current = setTimeout(async () => {
      setDiscovering(true);
      setDiscoveredUrl(value);
      try {
        const result = await onDiscover(value);
        setDiscoveryResult(result);

        // Auto-fill fields from discovery
        if (result.success) {
          if (result.name && !name) setName(result.name);
          if (result.description && !description) setDescription(result.description);
          if (result.transportType) setTransportType(result.transportType);
          if (result.authType) setAuthType(result.authType);
          if (result.mcpEndpointUrl && result.mcpEndpointUrl !== value) {
            setServerUrl(result.mcpEndpointUrl);
          }
        }
      } catch {
        // Discovery is a convenience; the form still works without it.
      } finally {
        setDiscovering(false);
      }
    }, 800);
  }, [onDiscover, transportType, name, description]);

  /** Manual discover button */
  const handleManualDiscover = useCallback(async () => {
    if (!onDiscover || !serverUrl.trim()) return;

    try {
      new URL(serverUrl);
    } catch {
      setError("Enter a full address, starting with https://.");
      return;
    }

    setDiscovering(true);
    setError(null);
    setDiscoveredUrl(serverUrl);
    try {
      const result = await onDiscover(serverUrl);
      setDiscoveryResult(result);
      if (result.success) {
        if (result.name && !name) setName(result.name);
        if (result.description && !description) setDescription(result.description);
        if (result.transportType) setTransportType(result.transportType);
        if (result.authType) setAuthType(result.authType);
        if (result.mcpEndpointUrl && result.mcpEndpointUrl !== serverUrl) {
          setServerUrl(result.mcpEndpointUrl);
        }
      }
    } catch {
      setDiscoveryResult({ success: false, method: "none", error: "Couldn't reach this address." });
    } finally {
      setDiscovering(false);
    }
  }, [onDiscover, serverUrl, name, description]);

  /** Open OAuth popup for MCP servers requiring OAuth */
  const handleOAuthConnect = useCallback(async () => {
    if (!onStartOAuth) return;

    const oauthMeta = discoveryResult?.oauthMetadata;
    if (!oauthMeta?.authorizationEndpoint || !oauthMeta?.tokenEndpoint) {
      setOauthError("Sign-in details aren't available yet. Enter the server address and select Discover first.");
      return;
    }

    setOauthConnecting(true);
    setOauthError(null);

    try {
      const authorizationUrl = await onStartOAuth({
        authorizationEndpoint: oauthMeta.authorizationEndpoint,
        tokenEndpoint: oauthMeta.tokenEndpoint,
        mcpServerUrl: discoveryResult?.mcpEndpointUrl ?? serverUrl,
        scopes: oauthMeta.scopesSupported,
        clientId: oauthClientId || undefined,
        registrationEndpoint: oauthMeta.registrationEndpoint,
        connectorName: name || discoveryResult?.name || undefined,
      });

      // Open popup
      const width = 600, height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      const popup = window.open(
        authorizationUrl,
        "doable-mcp-oauth",
        `width=${width},height=${height},left=${left},top=${top},popup=1`,
      );

      if (!popup) {
        setOauthError("Your browser blocked the sign-in window. Allow pop-ups for this site and try again.");
        setOauthConnecting(false);
        return;
      }

      // Listen for completion via postMessage
      const messageHandler = (ev: MessageEvent) => {
        const data = ev.data;
        if (!data || typeof data !== "object") return;
        if (data.type !== "doable:mcp-oauth-complete") return;

        window.removeEventListener("message", messageHandler);
        if (pollTimer) clearInterval(pollTimer);

        if (data.success) {
          setOauthConnected(true);
          setOauthError(null);
          // Refresh connectors since the callback created/updated the connector
          void onOAuthComplete?.();
        } else {
          setOauthError(data.error ?? "Couldn't sign in to this server. Try again.");
        }
        setOauthConnecting(false);
      };
      window.addEventListener("message", messageHandler);

      // Also poll for popup closure (fallback if postMessage doesn't fire)
      const pollTimer = setInterval(() => {
        if (popup.closed) {
          clearInterval(pollTimer);
          window.removeEventListener("message", messageHandler);
          setOauthConnecting(false);
          // Refresh connectors in case the token was saved
          void onOAuthComplete?.();
        }
      }, 500);
    } catch (err) {
      setOauthError(err instanceof Error ? err.message : "Couldn't start sign-in. Try again.");
      setOauthConnecting(false);
    }
  }, [onStartOAuth, onOAuthComplete, discoveryResult, serverUrl, name, oauthClientId]);

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) { setError("Enter a name for this server."); return; }
    if (isHttp && !serverUrl.trim()) { setError("Enter the server address."); return; }
    if (!isHttp && !serverCommand.trim()) { setError("Enter the command that starts this server."); return; }

    let credentials: Record<string, unknown> | undefined;
    if (authType === "bearer_token" && bearerToken.trim()) {
      credentials = { token: bearerToken.trim() };
    } else if (authType === "api_key" && apiKeyValue.trim()) {
      credentials = { apiKey: apiKeyValue.trim(), ...(apiKeyHeader.trim() ? { header: apiKeyHeader.trim() } : {}) };
    } else if (authType === "oauth2" && accessToken.trim()) {
      credentials = { access_token: accessToken.trim() };
    }

    let serverEnv: Record<string, string> | undefined;
    if (!isHttp) {
      const filtered = envPairs.filter((p) => p.key.trim() && p.value.trim());
      if (filtered.length > 0) {
        serverEnv = Object.fromEntries(filtered.map((p) => [p.key.trim(), p.value.trim()]));
      }
    }

    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || undefined,
        transportType,
        scope: "workspace",
        serverUrl: isHttp ? serverUrl.trim() : undefined,
        serverCommand: !isHttp ? serverCommand.trim() : undefined,
        serverArgs: !isHttp && serverArgs.trim()
          ? serverArgs.split(",").map((s) => s.trim()).filter(Boolean)
          : undefined,
        authType,
        credentials,
        serverEnv,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add this server. Try again.");
    } finally {
      setSaving(false);
    }
  }, [name, description, transportType, serverUrl, serverCommand, serverArgs, authType, bearerToken, apiKeyHeader, apiKeyValue, accessToken, envPairs, isHttp, onSubmit]);

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">Add MCP server</h3>
        <button onClick={onCancel} aria-label="Close" className="rounded-md p-1 transition-colors hover:bg-muted">
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        <div role="group" aria-labelledby="mcp-transport-label" className="space-y-1.5">
          <p id="mcp-transport-label" className="text-xs font-medium text-muted-foreground">Connection type</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(["streamable_http", "http_sse"] as const).map((key) => {
              const val = TRANSPORT_LABELS[key];
              return (
              <button
                key={key}
                type="button"
                aria-pressed={transportType === key}
                onClick={() => { setTransportType(key); setDiscoveryResult(null); }}
                className={cn("rounded-lg border p-3 text-left transition-colors", transportType === key ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border hover:bg-muted/50")}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  {key === "http_sse" ? <Radio className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                  <span className="text-xs font-medium text-foreground">{val.label}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-tight">{val.description}</p>
              </button>
              );
            })}
          </div>
        </div>

        {/* URL with auto-discovery for HTTP transports */}
        {isHttp && (
          <div className="space-y-1.5">
            <label htmlFor="mcp-url" className="text-xs font-medium text-muted-foreground">Server address</label>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <input
                  id="mcp-url"
                  type="url"
                  value={serverUrl}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder="https://mcp.example.com/v1"
                  className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring pr-8"
                />
                {discovering && (
                  <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                )}
                {!discovering && discoveryResult?.success && (
                  <CheckCircle2 aria-label="Server found" className="absolute right-2.5 top-2.5 h-4 w-4 text-success" />
                )}
              </div>
              {onDiscover && (
                <button
                  type="button"
                  onClick={() => void handleManualDiscover()}
                  disabled={discovering || !serverUrl.trim()}
                  className="flex shrink-0 items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
                  title="Look up what this server offers"
                >
                  {discovering ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                  Discover
                </button>
              )}
            </div>

            {/* Discovery results banner */}
            {discoveryResult && (
              <DiscoveryBanner result={discoveryResult} />
            )}
          </div>
        )}

        {/* stdio fields */}
        {!isHttp && (
          <>
            <div className="space-y-1.5">
              <label htmlFor="mcp-command" className="text-xs font-medium text-muted-foreground">Command</label>
              <input id="mcp-command" type="text" value={serverCommand} onChange={(e) => setServerCommand(e.target.value)} placeholder="npx -y @modelcontextprotocol/server-filesystem" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="mcp-args" className="text-xs font-medium text-muted-foreground">Arguments, separated by commas</label>
              <input id="mcp-args" type="text" value={serverArgs} onChange={(e) => setServerArgs(e.target.value)} placeholder="/path/to/dir, --verbose" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
            </div>
          </>
        )}

        <div className="space-y-1.5">
          <label htmlFor="mcp-name" className="text-xs font-medium text-muted-foreground">Name</label>
          <input id="mcp-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Team docs" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
          {discoveryResult?.success && discoveryResult.name && !name && (
            <p className="text-[10px] text-muted-foreground">
              Found: <span className="font-medium">{discoveryResult.name}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="mcp-description" className="text-xs font-medium text-muted-foreground">Description</label>
          <input id="mcp-description" type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this server provide?" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm outline-none focus:ring-2 focus:ring-ring" />
        </div>

        <div role="group" aria-labelledby="mcp-auth-label" className="space-y-1.5">
          <p id="mcp-auth-label" className="text-xs font-medium text-muted-foreground">Sign-in</p>
          <div className="flex flex-wrap gap-2">
            {([["none", "None"], ["api_key", "API key"], ["bearer_token", "Bearer token"], ["oauth2", "OAuth"]] as const).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={authType === key} onClick={() => setAuthType(key)} className={cn("rounded-md border px-3 py-1.5 text-xs font-medium transition-colors", authType === key ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground hover:bg-muted/50")}>
                {label}
              </button>
            ))}
          </div>
          {discoveryResult?.success && discoveryResult.authType && discoveryResult.authType !== "none" && (
            <p className="text-[10px] text-muted-foreground">
              This server asks for: <span className="font-medium">{AUTH_LABELS[discoveryResult.authType] ?? discoveryResult.authType}</span>
            </p>
          )}
        </div>

        {authType === "bearer_token" && (
          <div className="space-y-1.5">
            <label htmlFor="mcp-bearer" className="text-xs font-medium text-muted-foreground">Bearer token</label>
            <input id="mcp-bearer" type="password" value={bearerToken} onChange={(e) => setBearerToken(e.target.value)} placeholder="Sent in the Authorization header" autoComplete="off" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
          </div>
        )}

        {authType === "api_key" && (
          <>
            <div className="space-y-1.5">
              <label htmlFor="mcp-key-header" className="text-xs font-medium text-muted-foreground">Header name</label>
              <input id="mcp-key-header" type="text" value={apiKeyHeader} onChange={(e) => setApiKeyHeader(e.target.value)} placeholder="X-API-Key" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="mcp-key" className="text-xs font-medium text-muted-foreground">API key</label>
              <input id="mcp-key" type="password" value={apiKeyValue} onChange={(e) => setApiKeyValue(e.target.value)} placeholder="Sent as the header value" autoComplete="off" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
            </div>
          </>
        )}

        {authType === "oauth2" && (
          <div className="space-y-3">
            {discoveryResult?.oauthMetadata?.authorizationEndpoint && onStartOAuth && (
              <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
                <div className="flex items-center gap-2 text-xs">
                  <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="font-medium text-foreground">This server supports OAuth sign-in</span>
                </div>
                {discoveryResult.oauthMetadata.issuer && (
                  <p className="break-all text-[10px] text-muted-foreground">
                    Sign-in server: <span className="font-mono">{discoveryResult.oauthMetadata.issuer}</span>
                  </p>
                )}
                {oauthConnected ? (
                  <div role="status" className="flex items-center gap-2 text-xs text-success">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span className="font-medium">Connected. You can close this form.</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleOAuthConnect()}
                    disabled={oauthConnecting}
                    className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {oauthConnecting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ExternalLink className="h-3.5 w-3.5" />
                    )}
                    {oauthConnecting ? "Waiting for sign-in" : "Sign in with OAuth"}
                  </button>
                )}
                {oauthError && (
                  <div role="alert" className="flex items-center gap-1.5 text-[11px] text-danger">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    {oauthError}
                  </div>
                )}
              </div>
            )}

            {(!discoveryResult?.oauthMetadata?.authorizationEndpoint || !onStartOAuth) && (
              <div className="space-y-1.5">
                <label htmlFor="mcp-access-token" className="text-xs font-medium text-muted-foreground">Access token</label>
                <input id="mcp-access-token" type="password" value={accessToken} onChange={(e) => setAccessToken(e.target.value)} placeholder="Paste an OAuth access token" autoComplete="off" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
                <p className="text-[10px] text-muted-foreground">
                  Paste a token, or enter the server address above and select Discover to sign in instead.
                </p>
              </div>
            )}

            {discoveryResult?.oauthMetadata?.authorizationEndpoint && !oauthConnected && (
              <div className="space-y-1.5">
                <label htmlFor="mcp-client-id" className="text-xs font-medium text-muted-foreground">Client ID (optional)</label>
                <input id="mcp-client-id" type="text" value={oauthClientId} onChange={(e) => setOauthClientId(e.target.value)} placeholder="If required" className="w-full rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
                <p className="text-[10px] text-muted-foreground">
                  Some servers need a client ID. Leave it empty if yours doesn't.
                </p>
              </div>
            )}
          </div>
        )}

        {!isHttp && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">Environment variables</p>
              <button type="button" onClick={addEnvPair} className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
            {envPairs.length === 0 ? (
              <p className="text-[11px] text-muted-foreground">Optional. Passed to the server process when it starts.</p>
            ) : (
              <div className="space-y-2">
                {envPairs.map((pair, i) => (
                  <div key={i} className="flex gap-2">
                    <input type="text" value={pair.key} onChange={(e) => updateEnvPair(i, "key", e.target.value)} placeholder="KEY" aria-label={`Variable ${i + 1} name`} className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
                    <input type="password" value={pair.value} onChange={(e) => updateEnvPair(i, "value", e.target.value)} placeholder="value" aria-label={`Variable ${i + 1} value`} autoComplete="off" className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-ring" />
                    <button type="button" onClick={() => removeEnvPair(i)} aria-label={`Remove variable ${i + 1}`} className="rounded-md px-2 text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-center gap-1.5 text-xs text-danger">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button onClick={onCancel} className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors">{oauthConnected ? "Done" : "Cancel"}</button>
          {!oauthConnected && (
            <button onClick={() => void handleSubmit()} disabled={saving} className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Add server
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Discovery Banner ───────────────────────────────────────

function DiscoveryBanner({ result }: { result: DiscoveryResult }) {
  // The server card is remote input: link it only when it is a plain web address.
  const rawHomepage = result.serverCard?.serverInfo?.homepage;
  const homepage = rawHomepage && /^https?:\/\//i.test(rawHomepage) ? rawHomepage : undefined;
  if (!result.success) {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5 text-xs">
        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
        <div className="min-w-0">
          <p className="font-medium text-foreground">Couldn&apos;t look up this server</p>
          <p className="mt-0.5 break-words text-muted-foreground">{result.error ?? "You can still add it. Fill in the details below."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-success/30 bg-success/10 px-3 py-2.5">
      <div className="flex items-center gap-2 text-xs">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-success" />
        <span className="font-medium text-foreground">Server found</span>
      </div>

      <div className="mt-2 space-y-1.5">
        {/* Server info */}
        {result.serverCard?.serverInfo && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
            {result.serverCard.serverInfo.name && (
              <span className="text-foreground">
                <span className="text-muted-foreground">Name:</span> {result.serverCard.serverInfo.name}
                {result.serverCard.serverInfo.version && ` v${result.serverCard.serverInfo.version}`}
              </span>
            )}
            {homepage && (
              <a
                href={homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-foreground underline-offset-2 hover:underline"
              >
                Homepage <ExternalLink className="h-2.5 w-2.5" />
              </a>
            )}
          </div>
        )}

        {/* Capabilities */}
        {result.serverCard?.capabilities && (
          <div className="flex flex-wrap gap-1.5">
            {result.serverCard.capabilities.tools && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-background px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                <Wrench className="h-2.5 w-2.5" /> Tools
              </span>
            )}
            {result.serverCard.capabilities.resources && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-background px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                Resources
              </span>
            )}
            {result.serverCard.capabilities.prompts && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-background px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                Prompts
              </span>
            )}
          </div>
        )}

        {/* Discovered tools */}
        {result.tools && result.tools.length > 0 && (
          <div className="mt-1.5">
            <p className="mb-1 text-[10px] font-medium text-foreground">
              {result.toolCount ?? result.tools.length} tools available
            </p>
            <div className="flex flex-wrap gap-1">
              {result.tools.slice(0, 12).map((tool) => (
                <span
                  key={tool.name}
                  className="inline-flex max-w-full items-center truncate rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                  title={tool.description ?? tool.name}
                >
                  {tool.name}
                </span>
              ))}
              {result.tools.length > 12 && (
                <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] text-muted-foreground">
                  and {result.tools.length - 12} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Auth requirement hint */}
        {result.authType && result.authType !== "none" && (
          <div className="mt-1 space-y-0.5">
            <p className="text-[10px] text-warning">
              This server needs sign-in: <span className="font-medium">{AUTH_LABELS[result.authType] ?? result.authType}</span>
            </p>
            {result.oauthMetadata?.authorizationEndpoint && (
              <p className="text-[10px] text-muted-foreground">
                Choose OAuth below, then select Sign in with OAuth.
              </p>
            )}
            {result.authType === "oauth2" && !result.oauthMetadata?.authorizationEndpoint && !result.tools?.length && (
              <p className="text-[10px] text-muted-foreground">
                Couldn&apos;t find this server&apos;s sign-in details. You can paste an access token below.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
