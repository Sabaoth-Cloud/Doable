/**
 * AI engine resolution — decides which model and provider to use for a chat
 * request. Priority: admin enforcement → explicit request params → user prefs
 * → workspace defaults → platform defaults. The result is always forced onto
 * the platform provider.
 */

import { sql } from "../db/index.js";
import { aiSettingsQueries, platformAiDefaultsQueries } from "@doable/db";
import type { ByokProviderConfig } from "./providers/copilot.js";
import { ENCRYPTION_KEY } from "../lib/secrets.js";
import { applyPlatformAiDefault } from "../routes/auth/platform-ai-bootstrap.js";
import { enforcePlatformProvider } from "./platform-provider.js";

const aiSettingsDb = aiSettingsQueries(sql, ENCRYPTION_KEY);
const platformDefaults = platformAiDefaultsQueries(sql);

/**
 * Resolve which AI engine, model, and provider to use for a request.
 *
 * Priority chain:
 *   1. Admin enforcement — workspace_ai_settings.enforce_ai = true
 *   2. Explicit request params — providerId / model from body
 *   3. User preferences — from user_ai_preferences table
 *   4. Workspace defaults — from workspace_ai_settings
 *   5. Platform defaults — from platform_ai_defaults (per plan tier)
 * A "copilot" source means "Doth default": no provider choice, so it falls
 * through to the platform defaults.
 */
export async function resolveAiEngine(
  projectId: string,
  userId: string,
  overrides: {
    providerId?: string;
    provider?: ByokProviderConfig;
    model?: string;
  },
): Promise<{
  model?: string;
  provider?: ByokProviderConfig;
  /** Copilot SDK auth; Doth always runs on the platform provider, so never set. */
  githubToken?: string;
  providerId?: string;
  modelSource: string;
  providerSource: string;
}> {
  let resolvedProvider: ByokProviderConfig | undefined = overrides.provider;
  let resolvedModel: string | undefined = overrides.model;

  let modelSource: string = overrides.model ? "user_preference" : "system_default";
  let providerSource: string = overrides.provider ? "user_byok" : "fallback";

  let selectedProviderId: string | undefined = overrides.providerId;
  if (overrides.providerId) providerSource = "user_byok";

  let workspaceId: string | undefined;

  try {
    const [project] = await sql`SELECT workspace_id FROM projects WHERE id = ${projectId}`;
    workspaceId = project?.workspace_id;
    if (workspaceId) {
      const config = await aiSettingsDb.getEffectiveAiConfig(workspaceId, userId);

      if (config) {
        if (config.enforce_ai) {
          selectedProviderId = config.enforced_provider_id ?? undefined;
          resolvedModel = config.enforced_model ?? resolvedModel;
          modelSource = "admin_override";
          providerSource = "workspace_byok";
          resolvedProvider = undefined;
        } else if (!selectedProviderId && !resolvedProvider) {
          if (config.user_source === "custom" && config.user_provider_id) {
            selectedProviderId = config.user_provider_id;
            providerSource = "user_byok";
            if (!resolvedModel && config.user_provider_model) {
              resolvedModel = config.user_provider_model;
              modelSource = "user_preference";
            }
          } else if (config.default_source === "custom") {
            selectedProviderId = config.default_provider_id ?? undefined;
            providerSource = "workspace_byok";
            if (!resolvedModel && config.default_provider_model) {
              resolvedModel = config.default_provider_model;
              modelSource = "workspace_default";
            }
          }
        }
      }
    }
  } catch (err) {
    console.error("[Chat] Failed to resolve workspace/user AI config:", err);
  }

  // Tier 5: Platform defaults — if no provider resolved from tiers 1–4,
  // fall back to the admin-configured default for this workspace's plan.
  if (!selectedProviderId && !resolvedProvider && workspaceId) {
    try {
      const [ws] = await sql<{ plan: string }[]>`SELECT plan FROM workspaces WHERE id = ${workspaceId}`;
      if (ws?.plan) {
        const planDefault = await platformDefaults.getForPlan(ws.plan);
        if (planDefault) {
          if (planDefault.source === "custom" && planDefault.provider_id) {
            selectedProviderId = planDefault.provider_id;
            providerSource = "platform_default";
            if (!resolvedModel && planDefault.provider_model) {
              resolvedModel = planDefault.provider_model;
              modelSource = "platform_default";
            }
          }
        }
      }
    } catch (err) {
      console.error("[Chat] Failed to resolve platform AI defaults:", err);
    }
  }

  // Tier 5.5: Self-heal — still no usable provider after tiers 1–5 (the
  // workspace is on "Doth default" and no provider has been provisioned into
  // it), which would otherwise make app generation silently produce no files.
  //
  // Provision / point at the platform-configured provider on demand so app
  // generation works out of the box on EVERY install method (docker /
  // baremetal / doable-cli): applyPlatformAiDefault sources the key from
  // platform_config, which is env-seeded by seedAiProviderFromEnv and/or the
  // setup wizard. Nothing here is host-specific. Idempotent and self-limiting:
  // once the workspace has a usable default, the normal tiers resolve and this
  // block is skipped. No-ops safely when the operator configured no key.
  if (!selectedProviderId && !resolvedProvider && workspaceId) {
    try {
      const [ws] = await sql<{ plan: string; owner_id: string }[]>`
        SELECT plan, owner_id FROM workspaces WHERE id = ${workspaceId}
      `;
      if (ws?.owner_id) {
        const healed = await applyPlatformAiDefault(workspaceId, ws.owner_id, ws.plan ?? "free");
        if (healed) {
          const cfg = await aiSettingsDb.getEffectiveAiConfig(workspaceId, userId);
          if (cfg?.default_source === "custom" && cfg.default_provider_id) {
            selectedProviderId = cfg.default_provider_id;
            providerSource = "platform_seeded";
            if (!resolvedModel && cfg.default_provider_model) {
              resolvedModel = cfg.default_provider_model;
              modelSource = "platform_seeded";
            }
          }
        }
      }
    } catch (err) {
      console.error("[Chat] AI self-heal provisioning failed:", err);
    }
  }

  if (selectedProviderId && !resolvedProvider) {
    try {
      const providerData = await aiSettingsDb.getProviderWithKey(selectedProviderId);
      if (providerData) {
        resolvedProvider = {
          type: providerData.row.provider_type as "openai" | "azure" | "anthropic",
          baseUrl: providerData.row.base_url,
          apiKey: providerData.apiKey ?? undefined,
          bearerToken: providerData.bearerToken ?? undefined,
          ...(providerData.row.wire_api ? { wireApi: providerData.row.wire_api as "completions" | "responses" } : {}),
          ...(providerData.row.azure_api_version
            ? { azure: { apiVersion: providerData.row.azure_api_version } }
            : {}),
        };
      }
    } catch (err) {
      console.error("[Chat] Failed to decrypt provider key:", err);
    }
  }

  // Doth runs only on the platform provider: user-added providers and
  // providers sent in the request are never used.
  const enforced = await enforcePlatformProvider(resolvedProvider, resolvedModel, workspaceId);
  if (!enforced.kept) {
    selectedProviderId = undefined;
    providerSource = enforced.provider ? "platform" : "none";
    modelSource = "platform_default";
  }
  resolvedProvider = enforced.provider;
  resolvedModel = enforced.model;

  // BUG-GEMINI-400: Gemini's OpenAI-compat endpoint rejects parameters the
  // Copilot SDK sends (parallel_tool_calls, frequency_penalty, etc.) with a
  // 400 and empty body on multi-turn tool calls. Route through the local
  // proxy that strips those unsupported fields before forwarding to Google.
  if (resolvedProvider && isGeminiProvider(resolvedProvider.baseUrl)) {
    resolvedProvider = rewriteGeminiBaseUrl(resolvedProvider);
  }

  return {
    model: resolvedModel,
    provider: resolvedProvider,
    providerId: selectedProviderId,
    modelSource,
    providerSource,
  };
}

// ─── Gemini proxy helpers ──────────────────────────────────────────────────

const GEMINI_HOST_PATTERN = /generativelanguage\.googleapis\.com/i;

/** True when the baseUrl points to Google's Gemini API. */
function isGeminiProvider(baseUrl: string): boolean {
  return GEMINI_HOST_PATTERN.test(baseUrl);
}

/**
 * Rewrite a Gemini provider's baseUrl to route through the local proxy.
 * Example: `https://generativelanguage.googleapis.com/v1beta/openai/`
 *       → `http://127.0.0.1:${PORT}/__gemini-proxy/v1beta/openai/`
 */
function rewriteGeminiBaseUrl(provider: ByokProviderConfig): ByokProviderConfig {
  const port = process.env.PORT ?? "4000";
  const url = new URL(provider.baseUrl);
  const proxyBase = `http://127.0.0.1:${port}/__gemini-proxy${url.pathname}`;
  return { ...provider, baseUrl: proxyBase };
}
