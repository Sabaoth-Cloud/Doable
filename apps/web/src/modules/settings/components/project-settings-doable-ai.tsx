"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SectionCard } from "./project-settings-shared";
import { ProjectChatModelPicker } from "./project-chat-model-picker";

type Visibility = "auto" | "always-show" | "hide";

interface DoableAiSettings {
  enabled: boolean;
  systemPrompt: string | null;
  systemPromptOverride: string | null;
  thinkingVisibility: Visibility;
  chatModelOverride: string | null;
  embeddingModelOverride: string | null;
  defaultModel: string | null;
  embeddingModel: string | null;
  embeddingProviderId: string | null;
}

interface AiUsage {
  period: string;
  totals: { tokens: number; requests: number; costUsd: number };
  byMode: Record<string, {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    requestCount: number;
    costUsd: number;
  }>;
  topModels: Array<{ model: string; requestCount: number; totalTokens: number }>;
}

interface EmbeddingsStats {
  mode: string;
  tables: Array<{ table: string; column: string; rows: number }>;
  totalRows: number;
}

const SYSTEM_PROMPT_MAX = 4_096;

export function fmtTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function modeLabel(m: string): string {
  switch (m) {
    case "runtime-chat":  return "Chat inside apps";
    case "runtime-embed": return "Search inside apps";
    case "agent":         return "Building in the editor";
    default:              return m;
  }
}

const PERIODS = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "all", label: "All time" },
] as const;

const THINKING_OPTIONS = [
  { id: "auto", title: "Auto", body: "Shown in a collapsed Thinking section." },
  { id: "always-show", title: "Always show", body: "Shown above the answer, expanded." },
  { id: "hide", title: "Hide", body: "Removed before the app receives the answer." },
] as const;

interface Props {
  projectId: string;
  workspaceId: string;
  addToast: (kind: "success" | "error", msg: string) => void;
}

export function DoableAiTab({ projectId, workspaceId, addToast }: Props) {
  const [settings, setSettings] = useState<DoableAiSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState("");
  const [pendingChatModel, setPendingChatModel] = useState<string | null>(null);
  const [pendingVisibility, setPendingVisibility] = useState<Visibility>("auto");
  const [pendingEnabled, setPendingEnabled] = useState(true);

  // ── Usage card ──
  const [period, setPeriod] = useState<"today" | "7d" | "30d" | "all">("30d");
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);

  // ── Destructive embedding modal ──
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [embedStats, setEmbedStats] = useState<EmbeddingsStats | null>(null);
  const [embedConfirm, setEmbedConfirm] = useState("");
  const [embedNewModel, setEmbedNewModel] = useState("");
  const [embedBusy, setEmbedBusy] = useState(false);

  const refreshSettings = useCallback(() => {
    setLoading(true);
    apiFetch<{ data: DoableAiSettings }>(`/projects/${projectId}/ai-settings`)
      .then(({ data }) => {
        setSettings(data);
        setPendingPrompt(data.systemPromptOverride ?? "");
        setPendingChatModel(data.chatModelOverride);
        setPendingVisibility(data.thinkingVisibility ?? "auto");
        setPendingEnabled(data.enabled);
      })
      .catch((err) => addToast("error", err instanceof Error ? err.message : "Couldn't load AI settings."))
      .finally(() => setLoading(false));
  }, [projectId, addToast]);

  const refreshUsage = useCallback(() => {
    setUsageLoading(true);
    apiFetch<{ data: AiUsage }>(`/projects/${projectId}/ai-usage?period=${period}`)
      .then(({ data }) => setUsage(data))
      .catch(() => setUsage(null))
      .finally(() => setUsageLoading(false));
  }, [projectId, period]);

  useEffect(() => { refreshSettings(); }, [refreshSettings]);
  useEffect(() => { refreshUsage(); }, [refreshUsage]);

  const dirty = useMemo(() => {
    if (!settings) return false;
    return (
      pendingPrompt !== (settings.systemPromptOverride ?? "") ||
      pendingChatModel !== settings.chatModelOverride ||
      pendingVisibility !== (settings.thinkingVisibility ?? "auto") ||
      pendingEnabled !== settings.enabled
    );
  }, [settings, pendingPrompt, pendingChatModel, pendingVisibility, pendingEnabled]);

  const save = useCallback(async () => {
    setSaving(true);
    try {
      await apiFetch(`/projects/${projectId}/ai-settings`, {
        method: "PUT",
        body: JSON.stringify({
          enabled: pendingEnabled,
          thinkingVisibility: pendingVisibility,
          systemPromptOverride: pendingPrompt.trim().length === 0 ? null : pendingPrompt.trim(),
          chatModelOverride: pendingChatModel,
        }),
      });
      addToast("success", "AI settings saved.");
      refreshSettings();
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }, [projectId, pendingEnabled, pendingVisibility, pendingPrompt, pendingChatModel, addToast, refreshSettings]);

  const openEmbedModal = useCallback(async () => {
    setEmbedModalOpen(true);
    setEmbedConfirm("");
    setEmbedNewModel(settings?.embeddingModelOverride ?? settings?.embeddingModel ?? "");
    try {
      const r = await apiFetch<{ data: EmbeddingsStats }>(`/projects/${projectId}/embeddings/stats`);
      setEmbedStats(r.data);
    } catch {
      setEmbedStats({ mode: "unknown", tables: [], totalRows: 0 });
    }
  }, [projectId, settings]);

  const eraseEmbeddings = useCallback(async () => {
    if (embedConfirm !== "ERASE") {
      addToast("error", "Type ERASE to confirm.");
      return;
    }
    setEmbedBusy(true);
    try {
      const r = await apiFetch<{ ok: boolean; mode: string; tables: Array<{ table: string; deleted: number }> }>(
        `/projects/${projectId}/embeddings`,
        { method: "DELETE", body: JSON.stringify({ confirm: "ERASE" }) },
      );
      // After erasing, also persist the new embedding model override.
      if (embedNewModel.trim().length > 0) {
        await apiFetch(`/projects/${projectId}/ai-settings`, {
          method: "PUT",
          body: JSON.stringify({
            embeddingModelOverride: embedNewModel.trim(),
            // Required because PUT replaces NULL-able fields too.
            thinkingVisibility: pendingVisibility,
            systemPromptOverride: pendingPrompt.trim().length === 0 ? null : pendingPrompt.trim(),
            chatModelOverride: pendingChatModel,
            enabled: pendingEnabled,
          }),
        });
      }
      const deleted = r.tables.reduce((acc, t) => acc + t.deleted, 0);
      addToast("success", `Erased ${deleted.toLocaleString()} saved search entries.`);
      setEmbedModalOpen(false);
      setEmbedConfirm("");
      refreshSettings();
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Couldn't erase. Nothing was changed.");
    } finally {
      setEmbedBusy(false);
    }
  }, [projectId, embedConfirm, embedNewModel, addToast, refreshSettings, pendingVisibility, pendingPrompt, pendingChatModel, pendingEnabled]);

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const promptLength = pendingPrompt.length;
  const currentEmbedModel = settings.embeddingModelOverride ?? settings.embeddingModel;

  return (
    <div className="space-y-6" data-doable-ai-tab>
      <SectionCard
        title="AI inside this app"
        description="Turn this off to stop the app's AI features from answering, for example while the app is paused."
      >
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={pendingEnabled}
            onChange={(e) => setPendingEnabled(e.target.checked)}
            className="h-4 w-4 accent-primary"
            data-testid="ai-enabled-toggle"
          />
          <span className="text-sm font-medium text-foreground">
            {pendingEnabled ? "On" : "Off"}
          </span>
        </label>
      </SectionCard>

      <SectionCard
        title="Show the AI's reasoning"
        description="How the AI's reasoning appears in this app's chat."
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {THINKING_OPTIONS.map((opt) => {
            const active = pendingVisibility === opt.id;
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                  active ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"
                }`}
              >
                <input
                  type="radio"
                  name="thinking-visibility"
                  value={opt.id}
                  checked={active}
                  onChange={() => setPendingVisibility(opt.id)}
                  className="mt-1 accent-primary"
                  data-testid={`thinking-visibility-${opt.id}`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{opt.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{opt.body}</p>
                </div>
              </label>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard
        title="System prompt"
        description="Added to every AI request from this app. Only the AI sees it. Leave it empty to use the workspace default."
      >
        <div className="space-y-2">
          <textarea
            value={pendingPrompt}
            onChange={(e) => setPendingPrompt(e.target.value.slice(0, SYSTEM_PROMPT_MAX))}
            rows={6}
            aria-label="System prompt"
            placeholder="For example: answer in short bullet points, and say so when you don't know."
            className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground"
            data-testid="system-prompt-override"
          />
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
            <span>
              {promptLength.toLocaleString()} of {SYSTEM_PROMPT_MAX.toLocaleString()} characters
            </span>
            <button
              type="button"
              onClick={() => setPendingPrompt("")}
              className="shrink-0 underline-offset-2 hover:text-foreground hover:underline"
            >
              Clear
            </button>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Chat model"
        description="The model this app's chat uses. Keep the workspace default unless the app needs a specific one."
      >
        <ProjectChatModelPicker
          workspaceId={workspaceId}
          value={pendingChatModel}
          defaultModel={settings.defaultModel}
          onChange={setPendingChatModel}
        />
      </SectionCard>

      <SectionCard
        title="Search model"
        description="The model that turns this app's content into searchable data. Changing it erases that data, because each model stores it differently."
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="min-w-0 text-sm text-foreground">
            Current:{" "}
            <span className="break-all font-mono">{currentEmbedModel ?? "Workspace default"}</span>
          </p>
          <button
            type="button"
            onClick={openEmbedModal}
            className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-md border border-danger/40 px-3 py-2 text-sm font-medium text-danger hover:bg-danger/10"
            data-testid="open-embed-modal"
          >
            <Trash2 className="h-4 w-4" />
            Change model
          </button>
        </div>
      </SectionCard>

      <SectionCard
        title="AI usage"
        description="Requests and tokens used by this app's AI features."
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                aria-pressed={period === p.id}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  period === p.id ? "bg-primary text-primary-foreground" : "bg-muted/40 text-muted-foreground hover:text-foreground"
                }`}
                data-testid={`usage-period-${p.id}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            onClick={refreshUsage}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${usageLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {usage ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" data-testid="usage-totals">
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Total tokens</p>
                <p className="mt-1 text-xl font-semibold text-foreground">{fmtTokens(usage.totals.tokens)}</p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Requests</p>
                <p className="mt-1 text-xl font-semibold text-foreground">{usage.totals.requests.toLocaleString()}</p>
              </div>
            </div>

            {Object.keys(usage.byMode).length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-md border border-border">
                <table className="w-full text-sm text-foreground">
                  <thead className="bg-muted/30 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Use</th>
                      <th className="px-3 py-2 text-right font-medium">Requests</th>
                      <th className="px-3 py-2 text-right font-medium">Total tokens</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(usage.byMode).map(([mode, row]) => (
                      <tr key={mode} className="border-t border-border">
                        <td className="px-3 py-2">{modeLabel(mode)}</td>
                        <td className="px-3 py-2 text-right">{row.requestCount.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right">{fmtTokens(row.totalTokens)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {usage.topModels.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Top models</p>
                <ul className="space-y-1 text-sm">
                  {usage.topModels.map((m) => (
                    <li key={m.model} className="flex justify-between gap-3 text-muted-foreground">
                      <span className="min-w-0 truncate font-mono">{m.model}</span>
                      <span className="shrink-0">{m.requestCount.toLocaleString()} requests</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {usageLoading ? "Loading usage" : "No usage yet."}
          </p>
        )}
      </SectionCard>

      <div className="flex flex-wrap items-center justify-end gap-3 rounded-xl border border-border bg-card p-3">
        {dirty && (
          <p className="mr-auto flex items-center gap-1 text-xs text-warning">
            <AlertTriangle className="h-3 w-3" />
            Unsaved changes
          </p>
        )}
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={refreshSettings}
          className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
        >
          Discard
        </button>
        <button
          type="button"
          disabled={!dirty || saving}
          onClick={save}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          data-testid="save-doable-ai"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save
        </button>
      </div>

      <Dialog open={embedModalOpen} onOpenChange={(open) => { if (!embedBusy) setEmbedModalOpen(open); }}>
        <DialogContent data-testid="embed-erase-modal">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-danger">
              <AlertTriangle className="h-5 w-5" />
              Erase this app&apos;s search data?
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {embedStats
                ? `This deletes ${embedStats.totalRows.toLocaleString()} saved search entries. This can't be undone.`
                : "This deletes the app's saved search entries. This can't be undone."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label htmlFor="embed-new-model" className="block text-sm font-medium text-foreground">New search model</label>
              <input
                id="embed-new-model"
                type="text"
                value={embedNewModel}
                onChange={(e) => setEmbedNewModel(e.target.value)}
                placeholder="For example: text-embedding-3-small"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground"
                data-testid="embed-new-model"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="embed-confirm" className="block text-sm font-medium text-foreground">
                Type <code className="font-mono">ERASE</code> to confirm
              </label>
              <input
                id="embed-confirm"
                type="text"
                value={embedConfirm}
                onChange={(e) => setEmbedConfirm(e.target.value)}
                autoComplete="off"
                className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground"
                data-testid="embed-confirm-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEmbedModalOpen(false)} disabled={embedBusy}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={eraseEmbeddings}
              disabled={embedConfirm !== "ERASE" || embedBusy}
              data-testid="embed-erase-confirm"
            >
              {embedBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              Erase and switch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
