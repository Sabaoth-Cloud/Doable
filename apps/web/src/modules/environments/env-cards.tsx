"use client";

import { useState, useCallback } from "react";
import {
  ChevronDown, ChevronRight, Loader2, Star, Copy, Trash2,
  Pencil, FileText, Sparkles, BookOpen, Brain, Plug, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { apiFetch } from "@/lib/api";
import {
  useEnvironments,
  type Environment,
  type EnvironmentWithItems,
  type DefaultItems,
  type ContextSkill,
  type ContextRule,
  type Connector,
} from "./use-environments";
import { EnvAvatar, ScopeBadge, ItemList, RefPicker } from "./env-shared";
import { EditMetaForm, InstructionsSection } from "./env-forms";

// ─── Default Environment Card ───────────────────────────────

export function DefaultEnvironmentCard({ workspaceId }: { workspaceId: string }) {
  const [expanded, setExpanded] = useState(false);
  const [items, setItems] = useState<DefaultItems | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    if (items) return;
    setLoading(true);
    setLoadError(false);
    try {
      const res = await apiFetch<{ data: null; isCustom: false; items: DefaultItems }>(
        `/workspaces/${workspaceId}/environments-default`,
      );
      if (!res.isCustom && res.items) setItems(res.items);
    } catch { setLoadError(true); } finally { setLoading(false); }
  }, [workspaceId, items]);

  const handleToggle = () => { if (!expanded) void load(); setExpanded(!expanded); };
  const totalCount = items ? items.skills.length + items.rules.length + items.knowledge.length + items.connectors.length : null;

  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5">
      <button onClick={handleToggle} aria-expanded={expanded} className="flex w-full items-center gap-3 p-3 text-left">
        {expanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
        <EnvAvatar icon="\u{1F310}" />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-foreground">Workspace defaults</span>
            <Badge variant="outline" className="border-border px-1.5 py-0 text-[10px] text-muted-foreground">Automatic</Badge>
          </div>
          <p className="text-xs text-muted-foreground">Everything in the workspace, used when no environment is chosen</p>
        </div>
        {totalCount !== null && <span className="text-xs text-muted-foreground whitespace-nowrap">{totalCount} items</span>}
      </button>
      {expanded && (
        <div className="border-t border-border px-3 pb-3 pt-2">
          {loading ? (
            <div className="flex items-center justify-center py-4"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
          ) : loadError ? (
            <p className="py-2 text-xs text-danger">Couldn&apos;t load the workspace defaults. Close and open this again to retry.</p>
          ) : items ? (
            <div className="space-y-3">
              <p className="text-[11px] text-muted-foreground">Apps use these unless they pick their own environment.</p>
              <ItemList title="Skills" icon={<Sparkles className="h-3.5 w-3.5" />} items={items.skills.map((s) => ({ name: s.skill_name, sub: s.skill_content.slice(0, 50) }))} />
              <ItemList title="Rules" icon={<BookOpen className="h-3.5 w-3.5" />} items={items.rules.map((r) => ({ name: r.rule_name, sub: r.content.slice(0, 50) }))} />
              <ItemList title="Knowledge" icon={<Brain className="h-3.5 w-3.5" />} items={items.knowledge.map((k) => ({ name: k.filename, sub: k.content.slice(0, 50) }))} emptyMessage="None yet. Add knowledge in the Knowledge tab." />
              <ItemList title="Connectors" icon={<Plug className="h-3.5 w-3.5" />} items={items.connectors.map((c) => ({ name: c.name, sub: c.transport_type }))} />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

// ─── Custom Environment Card ────────────────────────────────

export function EnvironmentCard({
  env, workspaceId, isDefault, onDelete, onClone, onSetDefault, hooks,
}: {
  env: Environment; workspaceId: string; isDefault: boolean;
  onDelete: () => void; onClone: () => void; onSetDefault: () => void;
  hooks: ReturnType<typeof useEnvironments>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [detail, setDetail] = useState<EnvironmentWithItems | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);
  const [editingMeta, setEditingMeta] = useState(false);
  const [availableSkills, setAvailableSkills] = useState<ContextSkill[]>([]);
  const [availableRules, setAvailableRules] = useState<ContextRule[]>([]);
  const [availableConnectors, setAvailableConnectors] = useState<Connector[]>([]);

  const loadDetail = useCallback(async () => {
    setLoadingDetail(true);
    try {
      const [d, defaults] = await Promise.all([hooks.getEnvironment(env.id), hooks.getDefaultInfo()]).catch(() => [null, null] as const);
      if (!d || !defaults) return;
      setDetail(d);
      const items = defaults.items ?? { skills: [], rules: [], knowledge: [], connectors: [] };
      if (defaults.isCustom) {
        const wsItems = await apiFetch<{ data: null; isCustom: false; items: DefaultItems }>(`/workspaces/${workspaceId}/environments-default`);
        if (wsItems.items) { setAvailableSkills(wsItems.items.skills); setAvailableRules(wsItems.items.rules); setAvailableConnectors(wsItems.items.connectors); }
      } else { setAvailableSkills(items.skills); setAvailableRules(items.rules); setAvailableConnectors(items.connectors); }
    } catch { /* detail still renders; the pickers just have nothing to add */ } finally { setLoadingDetail(false); }
  }, [env.id, hooks, workspaceId]);

  const reloadDetail = useCallback(async () => { try { setDetail(await hooks.getEnvironment(env.id)); } catch { /* the panel shows the error */ } }, [env.id, hooks]);
  const handleToggle = () => { if (!expanded) void loadDetail(); setExpanded(!expanded); };
  const itemCount = detail ? detail.skills.length + detail.rules.length + detail.instructions.length + detail.knowledge.length + detail.connectors.length : null;

  return (
    <div className={cn("rounded-lg border transition-colors", isDefault ? "border-primary/40 bg-primary/5" : "border-border hover:border-foreground/20")}>
      <button onClick={handleToggle} aria-expanded={expanded} className="flex w-full items-center gap-3 p-3 text-left">
        {expanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
        <EnvAvatar icon={env.icon} color={env.color} />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-sm font-semibold text-foreground">{env.name}</span>
            <ScopeBadge scope={env.scope} />
            {isDefault && <Badge variant="outline" className="border-primary/40 bg-primary/10 px-1.5 py-0 text-[10px] text-foreground">Default</Badge>}
            {env.is_template && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Template</Badge>}
          </div>
          {env.description && <p className="text-xs text-muted-foreground truncate">{env.description}</p>}
        </div>
        {itemCount !== null && <span className="text-xs text-muted-foreground whitespace-nowrap">{itemCount} items</span>}
      </button>
      {expanded && (
        <div className="border-t border-border px-3 pb-3">
          {loadingDetail ? (
            <div className="flex items-center justify-center py-6"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
          ) : detail ? (
            <div className="space-y-3 pt-3">
              {editingMeta ? (
                <EditMetaForm env={env} onSave={async (data) => { await hooks.updateEnvironment(env.id, data); setEditingMeta(false); }} onCancel={() => setEditingMeta(false)} />
              ) : (
                <button onClick={() => setEditingMeta(true)} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
                  <Pencil className="h-3 w-3" /> Edit name, icon and colour
                </button>
              )}
              <RefPicker<ContextSkill> title="Skills" icon={<Sparkles className="h-3.5 w-3.5" />}
                available={availableSkills} included={detail.skills} getLabel={(s) => s.skill_name} getSubLabel={(s) => s.skill_content.slice(0, 40)}
                onAdd={async (id) => { await hooks.addSkillRef(env.id, id); await reloadDetail(); }}
                onRemove={async (id) => { await hooks.removeSkillRef(env.id, id); await reloadDetail(); }} />
              <RefPicker<ContextRule> title="Rules" icon={<BookOpen className="h-3.5 w-3.5" />}
                available={availableRules} included={detail.rules} getLabel={(r) => r.rule_name} getSubLabel={(r) => r.content.slice(0, 40)}
                onAdd={async (id) => { await hooks.addRuleRef(env.id, id); await reloadDetail(); }}
                onRemove={async (id) => { await hooks.removeRuleRef(env.id, id); await reloadDetail(); }} />
              <ItemList title="Knowledge" icon={<Brain className="h-3.5 w-3.5" />}
                items={detail.knowledge.map((k) => ({ name: k.filename, sub: `${k.content.length.toLocaleString()} characters` }))} emptyMessage="No knowledge files"
                onRemove={(i) => { const k = detail.knowledge[i]; if (k) hooks.removeKnowledge(env.id, k.filename).then(reloadDetail).catch(() => {}); }} />
              <RefPicker<Connector> title="Connectors" icon={<Plug className="h-3.5 w-3.5" />}
                available={availableConnectors} included={detail.connectors} getLabel={(c) => c.name} getSubLabel={(c) => c.transport_type}
                onAdd={async (id) => { await hooks.addConnectorRef(env.id, id); await reloadDetail(); }}
                onRemove={async (id) => { await hooks.removeConnectorRef(env.id, id); await reloadDetail(); }} />
              <InstructionsSection instructions={detail.instructions} envId={env.id} hooks={hooks} onReload={reloadDetail} />
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                {!isDefault && (
                  <button onClick={onSetDefault} className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:border-primary/30 hover:bg-primary/10">
                    <Star className="h-3 w-3" /> Make default
                  </button>
                )}
                <button onClick={onClone} className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted">
                  <Copy className="h-3 w-3" /> Duplicate
                </button>
                <button
                  onClick={async () => {
                    setExportFailed(false);
                    try {
                      const res = await apiFetch<{ data: unknown }>(`/workspaces/${workspaceId}/environments/${env.id}/export`);
                      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a"); a.href = url;
                      a.download = `${env.name.toLowerCase().replace(/\s+/g, "-")}-environment.json`;
                      a.click(); URL.revokeObjectURL(url);
                    } catch { setExportFailed(true); }
                  }}
                  className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted"
                >
                  <FileText className="h-3 w-3" /> Export
                </button>
                {exportFailed && <span role="alert" className="text-xs text-danger">Couldn&apos;t export. Try again.</span>}
                {!confirmDelete ? (
                  <button onClick={() => setConfirmDelete(true)} className="flex items-center gap-1.5 rounded-md border border-danger/30 px-2.5 py-1.5 text-xs text-danger hover:bg-danger/10">
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-danger">Delete this environment?</span>
                    <button onClick={onDelete} className="rounded bg-destructive px-2 py-1 text-xs text-destructive-foreground">Delete</button>
                    <button onClick={() => setConfirmDelete(false)} className="rounded border border-border px-2 py-1 text-xs">Cancel</button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
