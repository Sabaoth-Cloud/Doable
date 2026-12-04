"use client";

import { useState } from "react";
import { Plus, X, Loader2, Save, Check, FileText } from "lucide-react";
import { ColorPicker, DEFAULT_ICON, IconPicker, InlineEdit } from "./env-shared";
import type { useEnvironments } from "./use-environments";

// ─── Create Environment Form ────────────────────────────────

export function CreateEnvironmentForm({
  onSubmit, onCancel,
}: {
  onSubmit: (data: { name: string; description?: string; icon?: string; color?: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState(DEFAULT_ICON);
  const [color, setColor] = useState("blue");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try { await onSubmit({ name: name.trim(), description: description.trim() || undefined, icon, color }); } catch { /* the panel shows the error */ } finally { setSaving(false); }
  };

  return (
    <div className="rounded-lg border border-border bg-muted/30">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="text-xs font-semibold text-foreground">New environment</span>
        <button onClick={onCancel} aria-label="Close" className="rounded-md p-1 hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="space-y-3 p-3">
        <div>
          <label htmlFor="env-new-name" className="mb-1 block text-xs font-medium text-muted-foreground">Name</label>
          <input id="env-new-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Clinic apps" autoFocus
            className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring" />
        </div>
        <div>
          <label htmlFor="env-new-description" className="mb-1 block text-xs font-medium text-muted-foreground">Description</label>
          <input id="env-new-description" type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What apps using it have in common"
            className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring" />
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">Icon</p>
          <IconPicker value={icon} onChange={setIcon} />
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">Colour</p>
          <ColorPicker value={color} onChange={setColor} />
        </div>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted">Cancel</button>
          <button onClick={handleSubmit} disabled={saving || !name.trim()}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {saving && <Loader2 className="h-3 w-3 animate-spin" />}
            <Save className="h-3 w-3" /> Create
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Edit Metadata Form ─────────────────────────────────────

export function EditMetaForm({ env, onSave, onCancel }: {
  env: { name: string; description: string; icon: string; color: string };
  onSave: (data: { name?: string; description?: string; icon?: string; color?: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(env.name);
  const [description, setDescription] = useState(env.description);
  const [icon, setIcon] = useState(env.icon);
  const [color, setColor] = useState(env.color);
  const [saving, setSaving] = useState(false);

  return (
    <div className="space-y-2 rounded-md border border-border bg-muted/20 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-foreground">Edit environment</span>
        <button onClick={onCancel} aria-label="Close" className="rounded p-0.5 hover:bg-muted"><X className="h-3 w-3" /></button>
      </div>
      <input type="text" aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-input bg-background px-2 py-1 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring" />
      <input type="text" aria-label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description"
        className="w-full rounded border border-input bg-background px-2 py-1 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:ring-1 focus:ring-ring" />
      <IconPicker value={icon} onChange={setIcon} />
      <ColorPicker value={color} onChange={setColor} />
      <div className="flex justify-end gap-1">
        <button onClick={onCancel} className="rounded border border-border px-2 py-1 text-xs hover:bg-muted">Cancel</button>
        <button onClick={async () => { setSaving(true); try { await onSave({ name, description, icon, color }); } catch { /* the panel shows the error */ } finally { setSaving(false); } }}
          disabled={saving} className="flex items-center gap-1 rounded bg-primary px-2 py-1 text-xs text-primary-foreground disabled:opacity-50">
          {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Save
        </button>
      </div>
    </div>
  );
}

// ─── Instructions Section ───────────────────────────────────

export function InstructionsSection({
  instructions, envId, hooks, onReload,
}: {
  instructions: { id: string; filename: string; content: string }[];
  envId: string;
  hooks: ReturnType<typeof useEnvironments>;
  onReload: () => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try { await hooks.addInstruction(envId, name.trim(), content); await onReload(); setAdding(false); setName(""); setContent(""); } catch { /* the panel shows the error */ } finally { setSaving(false); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <FileText className="h-3.5 w-3.5" /> Instructions <span className="text-[10px]">({instructions.length})</span>
        </div>
        <button onClick={() => setAdding(!adding)}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted hover:text-foreground">
          <Plus className="h-3 w-3" /> Add
        </button>
      </div>

      {instructions.length === 0 && !adding && (
        <p className="pl-5 text-[11px] italic text-muted-foreground">No instructions yet</p>
      )}

      {instructions.map((instr) => (
        <div key={instr.id} className="group flex items-center gap-2 px-2 py-1 text-xs rounded hover:bg-muted/40">
          <InlineEdit
            value={instr.filename}
            onSave={async (val) => { await hooks.updateInstruction(envId, instr.id, { filename: val }); await onReload(); }}
            className="flex-1 text-xs font-medium min-w-0"
          />
          <button onClick={() => { hooks.removeInstruction(envId, instr.id).then(onReload).catch(() => {}); }}
            aria-label={`Remove ${instr.filename}`}
            className="shrink-0 rounded p-0.5 text-muted-foreground opacity-0 hover:text-danger focus-visible:opacity-100 group-hover:opacity-100">
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}

      {adding && (
        <div className="mt-1 space-y-2 rounded-md border border-border bg-muted/20 p-2">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="coding-standards.md" autoFocus
            className="w-full rounded border border-input bg-background px-2 py-1 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring" />
          <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="For example: always use TypeScript." rows={4}
            className="w-full resize-none rounded border border-input bg-background px-2 py-1 font-mono text-xs text-foreground outline-none focus:ring-1 focus:ring-ring" />
          <div className="flex justify-end gap-1">
            <button onClick={() => setAdding(false)} className="rounded border px-2 py-1 text-xs hover:bg-muted">Cancel</button>
            <button onClick={handleAdd} disabled={saving || !name.trim()} className="flex items-center gap-1 rounded bg-primary px-2 py-1 text-xs text-primary-foreground disabled:opacity-50">
              {saving && <Loader2 className="h-3 w-3 animate-spin" />} Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
