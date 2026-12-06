import { sql } from "../db/index.js";
import { platformAiDefaultsQueries } from "@doable/db";
import { getConfig, getEncryptedConfig } from "../lib/platformConfig.js";
import type { ByokProviderConfig } from "./providers/copilot.js";

const platformDefaults = platformAiDefaultsQueries(sql);

/**
 * The one AI provider Doth runs on: configured by SabaothCloud in platform_config
 * (seeded from the environment by seedAiProviderFromEnv). Null when none is set.
 */
export async function getPlatformProvider(): Promise<ByokProviderConfig | null> {
  const apiKey = await getEncryptedConfig("setup.ai_provider_key");
  if (!apiKey || apiKey === "null") return null;
  const type = (await getConfig("setup.ai_provider")) === "anthropic" ? "anthropic" : "openai";
  const baseUrl = (await getConfig("setup.ai_provider_base_url")) as string | null;
  return {
    type,
    baseUrl: baseUrl || (type === "anthropic" ? "https://api.anthropic.com" : "https://api.openai.com/v1"),
    apiKey,
  };
}

export function isPlatformProvider(p: ByokProviderConfig | undefined, platform: ByokProviderConfig): boolean {
  if (!p?.apiKey) return false;
  const norm = (u: string) => u.trim().replace(/\/+$/, "");
  return norm(p.baseUrl) === norm(platform.baseUrl) && p.apiKey === platform.apiKey;
}

async function platformModelFor(workspaceId: string | undefined): Promise<string | undefined> {
  if (workspaceId) {
    const [ws] = await sql<{ plan: string }[]>`SELECT plan FROM workspaces WHERE id = ${workspaceId}`;
    const planDefault = ws?.plan ? await platformDefaults.getForPlan(ws.plan) : null;
    if (planDefault?.provider_model) return planDefault.provider_model;
  }
  const model = await getConfig("setup.ai_model");
  return typeof model === "string" && model && model !== "null" ? model : undefined;
}

/**
 * Keeps a resolved provider only when it is the platform provider. Anything else
 * (a user-added provider, a Copilot account, a provider sent in the request) is
 * replaced by the platform provider and the plan's default model, since a model id
 * chosen for another provider may not exist on the platform one.
 */
export async function enforcePlatformProvider(
  provider: ByokProviderConfig | undefined,
  model: string | undefined,
  workspaceId: string | undefined,
): Promise<{ provider: ByokProviderConfig | undefined; model: string | undefined; kept: boolean }> {
  const platform = await getPlatformProvider();
  if (!platform) return { provider: undefined, model: undefined, kept: false };
  if (isPlatformProvider(provider, platform)) return { provider, model, kept: true };
  return { provider: platform, model: await platformModelFor(workspaceId), kept: false };
}
