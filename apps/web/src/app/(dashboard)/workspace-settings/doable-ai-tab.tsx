"use client";

/**
 * Workspace Settings → Doable AI tab.
 *
 * Workspace-wide defaults for the runtime AI plane. Projects in this
 * workspace inherit these silently unless they have a per-project override
 * configured in their own Project Settings → Doable AI tab.
 *
 * Surface:
 *   - Default system prompt (applies to every project that doesn't pin one)
 *   - Default thinking visibility (auto | always-show | hide)
 *   - Workspace-wide request and token usage (cost stays internal; customers see credits on /usage)
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, Save, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";

type ThinkingVisibility = "auto" | "always-show" | "hide";
type Period = "today" | "7d" | "30d" | "all";

interface WorkspaceAiExtras {
  defaultThinkingVisibility: ThinkingVisibility;
  defaultSystemPrompt: string | null;
  defaultEmbeddingProviderId: string | null;
  defaultEmbeddingModel: string | null;
}

interface WorkspaceUsage {
  period: Period;
  totals: { tokens: number; requests: number; costUsd: number };
  byMode: Record<
    string,
    {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
      requestCount: number;
      costUsd: number;
    }
  >;
  perProject: { projectId: string | null; requestCount: number; totalTokens: number }[];
}

function fmtTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}
function modeLabel(m: string): string {
  switch (m) {
    case "runtime-chat":  return "Chat inside apps";
    case "runtime-embed": return "Search inside apps";
    case "agent":         return "Building in the editor";
    default:              return m;
  }
}

interface Props {
  workspaceId: string;
  isAdmin: boolean;
  addToast: (variant: "success" | "error", msg: string) => void;
}

export function DoableAiWorkspaceTab({ workspaceId, isAdmin, addToast }: Props) {
  const [extras, setExtras] = useState<WorkspaceAiExtras | null>(null);
  const [form, setForm] = useState({
    defaultThinkingVisibility: "auto" as ThinkingVisibility,
    defaultSystemPrompt: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Usage
  const [period, setPeriod] = useState<Period>("30d");
  const [usage, setUsage] = useState<WorkspaceUsage | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);

  const loadExtras = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ data: WorkspaceAiExtras }>(
        `/workspaces/${workspaceId}/ai-extras`,
      );
      setExtras(res.data);
      setForm({
        defaultThinkingVisibility: res.data.defaultThinkingVisibility ?? "auto",
        defaultSystemPrompt: res.data.defaultSystemPrompt ?? "",
      });
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Failed to load workspace AI extras");
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  const loadUsage = useCallback(
    async (p: Period) => {
      setUsageLoading(true);
      try {
        const res = await apiFetch<{ data: WorkspaceUsage }>(
          `/workspaces/${workspaceId}/ai-usage?period=${encodeURIComponent(p)}`,
        );
        setUsage(res.data);
      } catch (e) {
        addToast("error", e instanceof Error ? e.message : "Failed to load workspace usage");
      } finally {
        setUsageLoading(false);
      }
    },
    [workspaceId, addToast],
  );

  useEffect(() => { void loadExtras(); }, [loadExtras]);
  useEffect(() => { void loadUsage(period); }, [loadUsage, period]);

  const save = useCallback(async () => {
    if (!isAdmin) {
      addToast("error", "Only workspace owners / admins can change workspace defaults.");
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch<{ data: WorkspaceAiExtras }>(
        `/workspaces/${workspaceId}/ai-extras`,
        {
          method: "PUT",
          body: JSON.stringify({
            defaultThinkingVisibility: form.defaultThinkingVisibility,
            defaultSystemPrompt: form.defaultSystemPrompt.trim() || null,
          }),
        },
      );
      setExtras((prev) => ({
        ...(prev ?? {} as WorkspaceAiExtras),
        defaultThinkingVisibility: res.data.defaultThinkingVisibility,
        defaultSystemPrompt: res.data.defaultSystemPrompt,
      }));
      addToast("success", "AI defaults saved.");
    } catch (e) {
      addToast("error", e instanceof Error ? e.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }, [form, workspaceId, isAdmin, addToast]);

  const totals = usage?.totals ?? { tokens: 0, requests: 0, costUsd: 0 };

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive flex gap-3 items-start">
        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
        <div>{loadError}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Sparkles className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-foreground">AI defaults</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                How the AI behaves inside apps built in this workspace. An app can set its own in its settings.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-5">
          {/* Default system prompt editor */}
          <div>
            <label className="text-xs font-medium text-foreground">Default system prompt</label>
            <textarea
              value={form.defaultSystemPrompt}
              onChange={(e) => setForm((f) => ({ ...f, defaultSystemPrompt: e.target.value }))}
              placeholder="For example: answer in short bullet points, and say so when you don't know."
              rows={5}
              maxLength={4096}
              disabled={!isAdmin}
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono disabled:opacity-60"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Added to every AI request from apps that don&apos;t set their own. {form.defaultSystemPrompt.length} of 4096 characters.
            </p>
          </div>

          {/* Thinking visibility */}
          <div>
            <p className="mb-2 text-xs font-medium text-foreground">Show the AI&apos;s reasoning</p>
            <div className="space-y-2">
              {([
                {
                  id: "auto" as const,
                  title: "Auto",
                  body: "Each app decides whether to show it.",
                },
                {
                  id: "always-show" as const,
                  title: "Always show",
                  body: "Apps show the reasoning, expanded.",
                },
                {
                  id: "hide" as const,
                  title: "Hide",
                  body: "The reasoning is removed before apps receive the answer.",
                },
              ] as const).map((opt) => {
                const active = form.defaultThinkingVisibility === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${active ? "border-primary bg-primary/10" : "border-border bg-background hover:border-primary/40"} ${!isAdmin ? "opacity-60 cursor-not-allowed" : ""}`}
                  >
                    <input
                      type="radio"
                      name="default-thinking"
                      value={opt.id}
                      checked={active}
                      disabled={!isAdmin}
                      onChange={() => setForm((f) => ({ ...f, defaultThinkingVisibility: opt.id }))}
                      className="mt-1 accent-primary"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{opt.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{opt.body}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {!isAdmin && (
            <div className="rounded-md border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
              Only workspace admins can change these defaults.
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={() => void save()} disabled={saving || !isAdmin} size="sm" className="gap-1.5">
              {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
              Save defaults
            </Button>
          </div>
        </div>
      </div>

      {/* ── Usage ──────────────────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4 sm:p-6">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-foreground">AI usage</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Requests and tokens used by apps in this workspace, including building in the editor.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["today", "7d", "30d", "all"] as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${period === p ? "bg-primary text-primary-foreground" : "bg-muted/40 text-muted-foreground hover:text-foreground"}`}
              >
                {p === "today" ? "Today" : p === "7d" ? "7 days" : p === "30d" ? "30 days" : "All time"}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Total tokens</div>
              <div className="mt-1 text-xl font-semibold">
                {usageLoading ? "-" : fmtTokens(totals.tokens)}
              </div>
            </div>
            <div className="rounded-md border bg-muted/30 p-3">
              <div className="text-xs text-muted-foreground">Requests</div>
              <div className="mt-1 text-xl font-semibold">
                {usageLoading ? "-" : totals.requests.toLocaleString()}
              </div>
            </div>
          </div>

          {usage && Object.keys(usage.byMode).length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">By use</p>
              <div className="overflow-hidden rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/30 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Use</th>
                      <th className="px-3 py-2 text-right font-medium">Requests</th>
                      <th className="px-3 py-2 text-right font-medium">Total tokens</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(usage.byMode).map(([mode, v]) => (
                      <tr key={mode} className="border-t">
                        <td className="px-3 py-2">{modeLabel(mode)}</td>
                        <td className="px-3 py-2 text-right">{v.requestCount.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right">{fmtTokens(v.totalTokens)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {usage && usage.perProject.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Top apps</p>
              <div className="overflow-hidden rounded-md border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/30 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">App</th>
                      <th className="px-3 py-2 text-right font-medium">Requests</th>
                      <th className="px-3 py-2 text-right font-medium">Tokens</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usage.perProject.map((row) => (
                      <tr key={row.projectId ?? "(orphan)"} className="border-t">
                        <td className="px-3 py-2 font-mono text-xs">
                          {row.projectId ? (
                            <Link href={`/projects/${row.projectId}/settings?tab=doable-ai`} className="text-foreground underline underline-offset-2">
                              {row.projectId.slice(0, 8)}
                            </Link>
                          ) : (
                            "Deleted app"
                          )}
                        </td>
                        <td className="px-3 py-2 text-right">{row.requestCount.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right">{fmtTokens(row.totalTokens)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
