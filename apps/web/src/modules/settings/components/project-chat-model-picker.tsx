"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";

import { apiFetch } from "@/lib/api";
import { useCustomProviders } from "@/modules/ai-settings/hooks/use-ai-settings";
import {
  useProviderModels,
  type ModelSectionState,
  EMPTY_MODEL_STATE,
} from "@/modules/ai-settings/components/model-config-hooks";
import { ModelCapabilityBadges } from "@/modules/ai-settings/components/model-config-fields";

interface Props {
  workspaceId: string;
  /** Current override model id, or null/empty to inherit workspace default. */
  value: string | null;
  /** Workspace-resolved default shown in the inherit option label. */
  defaultModel: string | null;
  onChange: (modelId: string | null) => void;
}

function modelFromState(state: ModelSectionState): string | null {
  const id = state.providerModel.trim();
  return id.length > 0 ? id : null;
}

export function ProjectChatModelPicker({
  workspaceId,
  value,
  defaultModel,
  onChange,
}: Props) {
  const { providers, loading: providersLoading } = useCustomProviders(workspaceId);

  const [inherit, setInherit] = useState(() => !value);
  const [state, setState] = useState<ModelSectionState>({ ...EMPTY_MODEL_STATE, source: "custom" });
  const [initialized, setInitialized] = useState(false);

  const {
    models: providerModels,
    loading: providerModelsLoading,
    refresh: refreshProviderModels,
  } = useProviderModels(workspaceId, state.providerId);

  const validProviders = useMemo(
    () => providers.filter((p) => p.is_valid && p.scope === "workspace"),
    [providers],
  );

  const providersReady = !providersLoading;

  // Best-effort: when loading an existing override, pick the provider that
  // actually lists that model id.
  useEffect(() => {
    if (initialized || !providersReady || !value) return;

    if (state.providerId && providerModels.some((m) => m.id === value)) {
      setState((s) => ({ ...s, providerModel: value }));
      setInitialized(true);
      return;
    }

    // Try each workspace provider until we find the model id.
    let cancelled = false;
    (async () => {
      for (const p of validProviders) {
        try {
          const json = await apiFetch<{ data?: { models?: { id: string }[] } }>(
            `/workspaces/${workspaceId}/ai-settings/providers/${p.id}/models`,
          );
          const models = json.data?.models ?? [];
          if (models.some((m) => m.id === value)) {
            if (!cancelled) {
              setState({
                source: "custom",
                providerId: p.id,
                providerModel: value,
              });
              setInitialized(true);
            }
            return;
          }
        } catch {
          // try next provider
        }
      }
      if (!cancelled) {
        // Override exists but we couldn't map it: keep the model id for when
        // the user picks a provider.
        setState((s) => ({ ...s, providerModel: value }));
        setInitialized(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    initialized,
    providersReady,
    value,
    validProviders,
    workspaceId,
    state.providerId,
    providerModels,
  ]);

  const applyState = (next: ModelSectionState) => {
    setState(next);
    onChange(modelFromState(next));
  };

  const handleInheritChange = (nextInherit: boolean) => {
    setInherit(nextInherit);
    onChange(nextInherit ? null : modelFromState(state) ?? value);
  };

  const inheritLabel = defaultModel
    ? `Workspace default (${defaultModel})`
    : "Workspace default";

  const showModelDropdown =
    !!state.providerId &&
    providerModels.length > 0 &&
    !providerModelsLoading;

  return (
    <div className="space-y-4" data-testid="chat-model-override">
      <div className="grid gap-3 sm:grid-cols-2">
        <label
          className={`cursor-pointer rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
            inherit
              ? "border-primary bg-primary/10"
              : "border-border hover:border-primary/40"
          }`}
        >
          <input
            type="radio"
            name="chat-model-mode"
            checked={inherit}
            onChange={() => handleInheritChange(true)}
            className="sr-only"
            data-testid="chat-model-inherit"
          />
          <p className="break-words text-sm font-medium text-foreground">{inheritLabel}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            The model set in AI settings for this workspace.
          </p>
        </label>
        <label
          className={`cursor-pointer rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
            !inherit
              ? "border-primary bg-primary/10"
              : "border-border hover:border-primary/40"
          }`}
        >
          <input
            type="radio"
            name="chat-model-mode"
            checked={!inherit}
            onChange={() => handleInheritChange(false)}
            className="sr-only"
            data-testid="chat-model-override-mode"
          />
          <p className="text-sm font-medium text-foreground">Pick one for this app</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Choose a provider and model connected to this workspace.
          </p>
        </label>
      </div>

      {!inherit && (
        <div className="space-y-4 rounded-lg border bg-muted/20 p-4">
          {providersLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading providers
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Provider
              </label>
              <select
                value={state.providerId}
                onChange={(e) =>
                  applyState({ ...state, providerId: e.target.value, providerModel: "" })
                }
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
                data-testid="chat-model-provider"
              >
                <option value="">Choose a provider</option>
                {validProviders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.provider_type})
                  </option>
                ))}
              </select>
              {validProviders.length === 0 && (
                <p className="mt-1 text-[10px] text-muted-foreground">
                  No workspace providers configured. Add one in{" "}
                  <a href="/ai-settings" className="text-foreground underline underline-offset-2">
                    AI settings
                  </a>
                  .
                </p>
              )}
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">Model</label>
                {state.providerId && (
                  <button
                    type="button"
                    onClick={refreshProviderModels}
                    className="inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
                    title="Refresh model list"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh
                  </button>
                )}
              </div>
              {providerModelsLoading && state.providerId ? (
                <div className="flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" /> Loading models
                </div>
              ) : showModelDropdown ? (
                <>
                  <select
                    value={state.providerModel}
                    onChange={(e) => applyState({ ...state, providerModel: e.target.value })}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
                    data-testid="chat-model-provider-model"
                  >
                    <option value="">Choose a model</option>
                    {providerModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name || m.id}
                        {m.supportsVision ? " [vision]" : ""}
                        {m.supportsTools ? " [tools]" : ""}
                      </option>
                    ))}
                  </select>
                  {state.providerModel && (
                    <ModelCapabilityBadges
                      model={providerModels.find((m) => m.id === state.providerModel)}
                    />
                  )}
                </>
              ) : (
                <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
                  {state.providerId
                    ? "No models discovered yet. Click Refresh or check the provider in AI settings."
                    : "Select a provider first."}
                </p>
              )}
            </div>
          </div>

          {value && !modelFromState(state) && (
            <p className="text-xs text-warning">
              Saved model: <span className="font-mono">{value}</span>. Choose a model above to change it.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
