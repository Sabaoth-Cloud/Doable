import { setConfig, setEncryptedConfig } from "./platformConfig.js";
import { sql } from "../db/index.js";
import { ENCRYPTION_KEY } from "./secrets.js";
import { DOABLE_APP_AI_DEFAULT_EMBED_DIMS } from "../ai/runtime-config.js";

// ─── Embedding provider helpers ────────────────────────────────────────────
//
// The platform-default embedding provider lives in TWO places:
//   1) platform_config.setup.embedding_*  → the platform fallback that every
//      workspace inherits silently (read by embedding-resolver.ts when no
//      workspace/project override exists).
//   2) ai_providers (scope=workspace, role='embedding') + bound onto the
//      admin's workspace_ai_settings.default_embedding_provider_id  →ensures
//      the admin's OWN projects already have embeddings working without an
//      additional workspace-level configuration step.
//
// Both writes happen in one transaction-ish flow. (1) is the source of truth
// for inheritance; (2) is a convenience so the admin's first project works.

async function probeEmbeddingEndpoint(
  baseUrl: string,
  apiKey: string,
  model: string,
): Promise<{ ok: true; dims: number } | { ok: false; error: string }> {
  try {
    const url = `${baseUrl.replace(/\/$/, "")}/embeddings`;
    // Mirror defaultEmbedExecutor (ai-proxy.ts): request a capped output
    // dimensionality so the probe validates the SAME vector size the runtime
    // will actually store. Keeps generated apps' pgvector ivfflat/hnsw
    // indexes (2000-dim limit) valid even when a model defaults higher
    // (e.g. gemini-embedding-001 → 3072). Retry without the param for models
    // that don't support output-dimension reduction.
    const requestedDims = DOABLE_APP_AI_DEFAULT_EMBED_DIMS;
    const probe = (includeDims: boolean) =>
      fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(
          includeDims && requestedDims > 0
            ? { model, input: "doable embedding self-test", dimensions: requestedDims }
            : { model, input: "doable embedding self-test" },
        ),
        signal: AbortSignal.timeout(10_000),
      });
    let res = await probe(true);
    if (!res.ok && (res.status === 400 || res.status === 422) && requestedDims > 0) {
      res = await probe(false);
    }
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return { ok: false, error: `HTTP ${res.status}: ${txt.slice(0, 200)}` };
    }
    const json = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
    const dims = json.data?.[0]?.embedding?.length ?? 0;
    if (!dims) return { ok: false, error: "Provider returned no embedding vector" };
    return { ok: true, dims };
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }
}

/** Stores the platform-default embedding provider; failures come back as { ok:false, error }. */
export async function savePlatformEmbeddingProvider(opts: {
  userId: string;
  provider: "openai" | "anthropic";
  apiKey: string;
  baseUrl: string;
  model: string;
  bindToAdminWorkspace: boolean;
}): Promise<{ ok: true; providerId: string | null; dims: number } | { ok: false; error: string }> {
  const probe = await probeEmbeddingEndpoint(opts.baseUrl, opts.apiKey, opts.model);
  if (!probe.ok) {
    return { ok: false, error: probe.error };
  }

  // 1) Persist the platform-config fallback (encrypted key, plain everything
  // else). embedding-resolver.ts reads these on every /__doable/ai/embed call
  // when no workspace/project override exists.
  await setConfig("setup.embedding_provider", opts.provider, { updatedBy: opts.userId });
  await setConfig("setup.embedding_base_url", opts.baseUrl, { updatedBy: opts.userId });
  await setConfig("setup.embedding_model", opts.model, { updatedBy: opts.userId });
  await setEncryptedConfig("setup.embedding_api_key", opts.apiKey, opts.userId);

  // 2) Mirror into ai_providers + workspace_ai_settings for the admin's
  // workspace so /admin/ai-settings can list it like any other workspace
  // provider, AND so the admin's own projects work out-of-the-box.
  let providerId: string | null = null;
  if (opts.bindToAdminWorkspace) {
    try {
      const [adminWorkspace] = await sql<{ id: string }[]>`
        SELECT w.id FROM workspaces w
        JOIN workspace_members m ON m.workspace_id = w.id
        WHERE m.user_id = ${opts.userId} AND m.role IN ('owner', 'admin')
        ORDER BY w.created_at LIMIT 1
      `;
      if (adminWorkspace) {
        const label = `${opts.provider} embeddings (${opts.model})`;
        const [existing] = await sql<{ id: string }[]>`
          SELECT id FROM ai_providers
          WHERE workspace_id = ${adminWorkspace.id}
            AND scope = 'workspace'
            AND role IN ('embedding', 'both')
          ORDER BY updated_at DESC NULLS LAST, created_at DESC
          LIMIT 1
        `;
        if (existing) {
          await sql`
            UPDATE ai_providers
            SET encrypted_api_key = pgp_sym_encrypt(${opts.apiKey}, ${ENCRYPTION_KEY}),
                provider_type = ${opts.provider}::ai_provider_type,
                base_url = ${opts.baseUrl},
                role = 'embedding',
                label = ${label},
                is_valid = true,
                updated_at = now()
            WHERE id = ${existing.id}
          `;
          providerId = existing.id;
        } else {
          const [created] = await sql<{ id: string }[]>`
            INSERT INTO ai_providers (
              workspace_id, label, provider_type, base_url,
              encrypted_api_key, is_valid, added_by, scope, role
            ) VALUES (
              ${adminWorkspace.id}, ${label}, ${opts.provider}::ai_provider_type,
              ${opts.baseUrl}, pgp_sym_encrypt(${opts.apiKey}, ${ENCRYPTION_KEY}),
              true, ${opts.userId}, 'workspace'::ai_account_scope, 'embedding'
            ) RETURNING id
          `;
          providerId = created?.id ?? null;
        }
        if (providerId) {
          await sql`
            INSERT INTO workspace_ai_settings (
              workspace_id, default_embedding_provider_id, default_embedding_model, updated_by
            ) VALUES (
              ${adminWorkspace.id}, ${providerId}, ${opts.model}, ${opts.userId}
            )
            ON CONFLICT (workspace_id) DO UPDATE SET
              default_embedding_provider_id = EXCLUDED.default_embedding_provider_id,
              default_embedding_model       = EXCLUDED.default_embedding_model,
              updated_by                    = EXCLUDED.updated_by
          `;
        }
      }
    } catch (err) {
      // Non-fatal: platform_config write is the inheritance source-of-truth.
      // Workspace-binding failures still leave embeddings working for every
      // workspace via the platform fallback path.
      console.warn("[embedding] embedding provider workspace bind failed:", err);
    }
  }

  return { ok: true, providerId, dims: probe.dims };
}
