"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import { PROVIDER_BY_ID } from "@doable/shared";

// ─── Constants ──────────────────────────────────────────────

export type WorkspaceDefaultsUpdateData = {
  defaultSource?: "copilot" | "custom";
  defaultProviderId?: string | null;
  defaultProviderModel?: string | null;
  suggestionSource?: "copilot" | "custom";
  suggestionProviderId?: string | null;
  suggestionProviderModel?: string | null;
  enforceAi?: boolean;
  enforcedProviderId?: string | null;
  enforcedModel?: string | null;
  showModelSelector?: boolean;
};

export type UserPreferencesUpdateData = {
  source?: "copilot" | "custom";
  providerId?: string | null;
  providerModel?: string | null;
  suggestionSource?: "copilot" | "custom";
  suggestionProviderId?: string | null;
  suggestionProviderModel?: string | null;
};

export const FALLBACK_MODELS = [
  { id: "", label: "Auto (recommended)" },
  { id: "claude-sonnet-4", label: "Claude Sonnet 4" },
  { id: "gpt-4o", label: "GPT-4o" },
  { id: "gpt-4o-mini", label: "GPT-4o Mini" },
  { id: "gpt-4.1", label: "GPT-4.1" },
  { id: "gpt-4.1-mini", label: "GPT-4.1 Mini" },
  { id: "gpt-4.1-nano", label: "GPT-4.1 Nano" },
  { id: "o3-mini", label: "o3-mini" },
  { id: "o4-mini", label: "o4-mini" },
  { id: "gemini-2.0-flash-001", label: "Gemini 2.0 Flash" },
];

export const CUSTOM_MODEL_SENTINEL = "__type_custom_id__";

// ─── Types ──────────────────────────────────────────────────

export type Source = "copilot" | "custom";

export interface ModelSectionState {
  source: Source;
  providerId: string;
  providerModel: string;
}

export const EMPTY_MODEL_STATE: ModelSectionState = {
  source: "copilot",
  providerId: "",
  providerModel: "",
};

export interface ProviderModelInfo {
  id: string;
  name: string | null;
  contextWindow: number | null;
  supportsTools: boolean;
  supportsVision: boolean;
}

// ─── Hooks ──────────────────────────────────────────────────

/** Maps a catalog preset's defaultModels to ProviderModelInfo rows. */
function catalogFallbackModels(presetId: string | null | undefined): ProviderModelInfo[] {
  if (!presetId) return [];
  const preset = PROVIDER_BY_ID[presetId as keyof typeof PROVIDER_BY_ID];
  if (!preset || preset.defaultModels.length === 0) return [];
  return preset.defaultModels.map((m) => ({
    id: m.id,
    name: m.name ?? null,
    contextWindow: m.contextWindow ?? null,
    supportsTools: m.supportsTools ?? true,
    supportsVision: m.supportsVision ?? false,
  }));
}

/**
 * Fetches discovered models for a custom provider from the provider-bridge cache.
 *
 * `presetId` (when known) provides a catalog fallback so providers added
 * before catalog-seeding existed — or whose SDK exposes no /models discovery
 * (e.g. DeepSeek) — still populate the dropdown.
 */
export function useProviderModels(
  workspaceId: string | null,
  providerId: string,
  presetId?: string | null,
) {
  const [models, setModels] = useState<ProviderModelInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => {
    if (!workspaceId || !providerId) {
      setModels([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const res = await apiFetch<{
          data: { models: ProviderModelInfo[]; cachedAt: string | null };
        }>(`/workspaces/${workspaceId}/ai-settings/providers/${providerId}/models`);
        const cached = res.data?.models ?? [];

        if (cached.length > 0) {
          if (!cancelled) setModels(cached);
        } else {
          try {
            const disc = await apiFetch<{ data: ProviderModelInfo[] }>(
              `/workspaces/${workspaceId}/ai-settings/providers/${providerId}/discover-models`,
              { method: "POST" },
            );
            const discovered = (disc.data ?? []).map((m: ProviderModelInfo) => ({
              id: m.id,
              name: m.name ?? null,
              contextWindow: m.contextWindow ?? null,
              supportsTools: m.supportsTools ?? true,
              supportsVision: m.supportsVision ?? false,
            }));
            if (!cancelled) {
              setModels(discovered.length > 0 ? discovered : catalogFallbackModels(presetId));
            }
          } catch {
            if (!cancelled) setModels(catalogFallbackModels(presetId));
          }
        }
      } catch {
        if (!cancelled) setModels([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [workspaceId, providerId, presetId, refreshKey]);

  return { models, loading, refresh };
}

// ─── Helpers ────────────────────────────────────────────────

import type { ApiWorkspaceAiDefaults } from "@/lib/api";

export function deriveSource(
  defaults: ApiWorkspaceAiDefaults | null,
  prefix: "default" | "suggestion",
): ModelSectionState {
  if (!defaults) return EMPTY_MODEL_STATE;
  if (prefix === "default") {
    return {
      source: defaults.default_source ?? "copilot",
      providerId: defaults.default_provider_id ?? "",
      providerModel: defaults.default_provider_model ?? "",
    };
  }
  return {
    source: defaults.suggestion_source ?? "copilot",
    providerId: defaults.suggestion_provider_id ?? "",
    providerModel: defaults.suggestion_provider_model ?? "",
  };
}
