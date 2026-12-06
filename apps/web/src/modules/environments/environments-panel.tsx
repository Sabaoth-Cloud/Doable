"use client";

import { useState, useEffect } from "react";
import { Plus, Loader2, AlertCircle, RefreshCw, LayoutGrid, FileText, Copy, Store, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiFetch } from "@/lib/api";
import { useEnvironments } from "./use-environments";
import { EnvAvatar } from "./env-shared";
import { CreateEnvironmentForm } from "./env-forms";
import { DefaultEnvironmentCard, EnvironmentCard } from "./env-cards";
import { ProjectEnvironmentView } from "./env-project-view";
import { useMarketplaceInstalls } from "@/modules/marketplace/use-marketplace";

// ─── Installed-from-Marketplace section ─────────────────────

function InstalledMarketplaceListings({ workspaceId, onChange }: { workspaceId: string; onChange: () => void }) {
  const { installs, loading, uninstall, refresh } = useMarketplaceInstalls(workspaceId);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const handleUninstall = async (listingId: string, title: string) => {
    if (!window.confirm(`Uninstall ${title}? Its environment is removed from this workspace.`)) return;
    setBusyId(listingId);
    setFailed(false);
    try {
      await uninstall(listingId);
      // Uninstall deletes the cloned environment row, so the list below must drop it too.
      onChange();
    } catch {
      setFailed(true);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return null;
  if (installs.length === 0) return null;

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <div className="flex items-center gap-2">
          <Store className="h-3.5 w-3.5 text-muted-foreground" />
          <h3 className="text-xs font-semibold text-foreground">From the Marketplace</h3>
          <Badge variant="secondary" className="text-[10px]">{installs.length}</Badge>
        </div>
        <button onClick={() => void refresh()} aria-label="Refresh" className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground" title="Refresh">
          <RefreshCw className="h-3 w-3" />
        </button>
      </div>
      {failed && <p role="alert" className="border-b border-border px-3 py-2 text-xs text-danger">Couldn&apos;t uninstall. Try again.</p>}
      <ul className="divide-y divide-border">
        {installs.map((inst) => {
          const title = inst.listing_title ?? "Marketplace listing";
          return (
            <li key={inst.id} className="flex items-center gap-3 px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground">
                  Version {inst.version}, installed {new Date(inst.installed_at).toLocaleDateString()}
                  {inst.is_modified && <span className="ml-1.5 text-warning">Changed since install</span>}
                </p>
              </div>
              <button
                onClick={() => void handleUninstall(inst.listing_id, title)}
                disabled={busyId === inst.listing_id}
                className="flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:border-danger/30 hover:bg-danger/10 hover:text-danger disabled:opacity-50"
              >
                {busyId === inst.listing_id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                Uninstall
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ─── Template Gallery Dialog ────────────────────────────────

interface TemplateEnv { id: string; name: string; description: string; icon: string; color: string; }

function TemplateGallery({ open, onClose, onUse }: {
  open: boolean; onClose: () => void; onUse: (templateId: string, name: string) => Promise<unknown>;
}) {
  const [templates, setTemplates] = useState<TemplateEnv[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [cloning, setCloning] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setLoadFailed(false);
    apiFetch<{ data: TemplateEnv[] }>("/workspaces/environments/templates")
      .then((res) => setTemplates(res.data))
      .catch(() => { setTemplates([]); setLoadFailed(true); })
      .finally(() => setLoading(false));
  }, [open]);

  const handleUse = async (t: TemplateEnv) => {
    setCloning(t.id);
    try { await onUse(t.id, t.name); onClose(); } catch { /* the panel shows the error */ } finally { setCloning(null); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Environment templates</DialogTitle>
          <DialogDescription className="text-muted-foreground">Start from a ready-made environment. You get your own copy to change.</DialogDescription>
        </DialogHeader>
        <div className="max-h-[400px] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : templates.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <LayoutGrid className="mb-2 h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">{loadFailed ? "Couldn't load templates. Try again later." : "No templates yet."}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {templates.map((t) => (
                <div key={t.id} className="flex flex-col rounded-lg border border-border p-3">
                  <div className="mb-1.5 flex items-center gap-2">
                    <EnvAvatar icon={t.icon} color={t.color} size="sm" />
                    <span className="truncate text-sm font-medium text-foreground">{t.name}</span>
                  </div>
                  {t.description && <p className="mb-2 line-clamp-2 text-[11px] text-muted-foreground">{t.description}</p>}
                  <button onClick={() => void handleUse(t)} disabled={cloning === t.id}
                    className="mt-auto flex items-center justify-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs hover:bg-muted disabled:opacity-50">
                    {cloning === t.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Copy className="h-3 w-3" />} Use template
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Workspace Environments View ────────────────────────────

function WorkspaceEnvironmentsView({ workspaceId }: { workspaceId: string }) {
  const hooks = useEnvironments(workspaceId);
  const { environments, loading, error, refresh, createEnvironment, deleteEnvironment, cloneEnvironment, setDefault, getDefaultInfo } = hooks;
  const [showCreate, setShowCreate] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [defaultEnvId, setDefaultEnvId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  useEffect(() => {
    if (!workspaceId) return;
    getDefaultInfo().then((info) => { setDefaultEnvId(info.isCustom && info.data ? info.data.id : null); }).catch(() => {});
  }, [workspaceId, getDefaultInfo]);

  const handleCreate = async (data: { name: string; description?: string; icon?: string; color?: string }) => { await createEnvironment(data); setShowCreate(false); };
  const handleSetDefault = async (envId: string) => { await setDefault(envId); setDefaultEnvId(envId); };
  const shownError = error ?? importError;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {environments.length} {environments.length === 1 ? "environment" : "environments"}
        </p>
        <div className="flex flex-wrap items-center gap-1">
          <button onClick={() => void refresh()} aria-label="Refresh" className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" title="Refresh"><RefreshCw className="h-3.5 w-3.5" /></button>
          <button onClick={() => setShowTemplates(true)} className="flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs hover:bg-muted"><LayoutGrid className="h-3.5 w-3.5" /> Templates</button>
          <label className="flex cursor-pointer items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs hover:bg-muted focus-within:ring-2 focus-within:ring-ring">
            <FileText className="h-3.5 w-3.5" /> Import
            <input type="file" accept=".json" className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0]; if (!file) return;
                setImportError(null);
                try {
                  const bundle = JSON.parse(await file.text());
                  await apiFetch(`/workspaces/${workspaceId}/environments/import`, { method: "POST", body: JSON.stringify(bundle) });
                  void refresh();
                } catch (err) {
                  setImportError(err instanceof SyntaxError ? "That file isn't a valid environment export." : err instanceof Error ? err.message : "Couldn't import that file.");
                }
                e.target.value = "";
              }} />
          </label>
          <button onClick={() => setShowCreate(!showCreate)} className="flex items-center gap-1 rounded-md bg-primary px-2.5 py-1 text-xs text-primary-foreground hover:bg-primary/90">
            <Plus className="h-3.5 w-3.5" /> New
          </button>
        </div>
      </div>
      <div className="space-y-3">
        <InstalledMarketplaceListings workspaceId={workspaceId} onChange={() => void refresh()} />
        {showCreate && <CreateEnvironmentForm onSubmit={handleCreate} onCancel={() => setShowCreate(false)} />}
        {shownError && (
          <div role="alert" className="flex items-center gap-2 rounded-md border border-danger/30 bg-danger/10 p-3">
            <AlertCircle className="h-4 w-4 shrink-0 text-danger" /><span className="text-xs text-danger">{shownError}</span>
          </div>
        )}
        {loading ? (
          <div className="flex items-center justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : (
          <div className="space-y-2">
            {!defaultEnvId && <DefaultEnvironmentCard workspaceId={workspaceId} />}
            {environments.map((env) => (
              <EnvironmentCard key={env.id} env={env} workspaceId={workspaceId} isDefault={defaultEnvId === env.id} hooks={hooks}
                onDelete={() => { deleteEnvironment(env.id).catch(() => {}); }}
                onClone={() => { cloneEnvironment(env.id).catch(() => {}); }}
                onSetDefault={() => { handleSetDefault(env.id).catch(() => {}); }} />
            ))}
            {environments.length === 0 && !showCreate && (
              <div className="flex flex-col items-center rounded-lg border-2 border-dashed border-border p-6 text-center">
                <p className="text-xs text-muted-foreground">Create an environment to give a group of apps their own skills, rules and connectors.</p>
                <button onClick={() => setShowCreate(true)} className="mt-3 flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground hover:bg-primary/90">
                  <Plus className="h-3.5 w-3.5" /> New environment
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <TemplateGallery open={showTemplates} onClose={() => setShowTemplates(false)} onUse={(id, name) => cloneEnvironment(id, name)} />
    </div>
  );
}

// ─── Main Panel ─────────────────────────────────────────────

interface EnvironmentsPanelProps { workspaceId: string; projectId?: string; }

export function EnvironmentsPanel({ workspaceId, projectId }: EnvironmentsPanelProps) {
  if (projectId) return <ProjectEnvironmentView workspaceId={workspaceId} projectId={projectId} />;
  return <WorkspaceEnvironmentsView workspaceId={workspaceId} />;
}

export default EnvironmentsPanel;
