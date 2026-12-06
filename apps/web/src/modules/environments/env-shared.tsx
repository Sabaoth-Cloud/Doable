"use client";

import { useState, useEffect } from "react";
import {
  Pencil, X, Check, Loader2, Plus,
  CheckSquare, Square, Sparkles, Brain,
  Plug, FileText, Boxes, Key,
  Wrench, Rocket, Laptop, Palette, Package, Microscope, Target, Zap, Globe, Hammer, Bot,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

// ─── Constants ──────────────────────────────────────────────

// User-chosen tag colours: `swatch` for the picker, `tile` for the icon chip.
export const COLOR_OPTIONS = [
  { value: "blue", swatch: "bg-blue-500", tile: "bg-blue-500/15 text-blue-700 dark:text-blue-300" },
  { value: "green", swatch: "bg-green-500", tile: "bg-green-500/15 text-green-700 dark:text-green-300" },
  { value: "purple", swatch: "bg-purple-500", tile: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
  { value: "orange", swatch: "bg-orange-500", tile: "bg-orange-500/15 text-orange-700 dark:text-orange-300" },
  { value: "pink", swatch: "bg-pink-500", tile: "bg-pink-500/15 text-pink-700 dark:text-pink-300" },
  { value: "yellow", swatch: "bg-yellow-500", tile: "bg-yellow-500/15 text-yellow-800 dark:text-yellow-300" },
  { value: "red", swatch: "bg-red-500", tile: "bg-red-500/15 text-red-700 dark:text-red-300" },
  { value: "teal", swatch: "bg-teal-500", tile: "bg-teal-500/15 text-teal-700 dark:text-teal-300" },
];

// Stored icon values are the original emoji, so existing environments keep their choice; we render the matching icon.
export const ICON_OPTIONS: { value: string; label: string; Icon: LucideIcon }[] = [
  { value: "\u{1F527}", label: "Wrench", Icon: Wrench },
  { value: "\u{1F680}", label: "Rocket", Icon: Rocket },
  { value: "\u{1F4BB}", label: "Laptop", Icon: Laptop },
  { value: "\u{1F3A8}", label: "Palette", Icon: Palette },
  { value: "\u{1F4E6}", label: "Package", Icon: Package },
  { value: "\u{1F52C}", label: "Microscope", Icon: Microscope },
  { value: "\u{1F3AF}", label: "Target", Icon: Target },
  { value: "\u26A1", label: "Lightning", Icon: Zap },
  { value: "\u{1F310}", label: "Globe", Icon: Globe },
  { value: "\u{1F6E0}\uFE0F", label: "Tools", Icon: Hammer },
  { value: "\u{1F4DD}", label: "Notes", Icon: FileText },
  { value: "\u{1F916}", label: "Robot", Icon: Bot },
];
export const DEFAULT_ICON = "\u{1F527}";

export function EnvAvatar({ icon, color, size = "md" }: { icon?: string | null; color?: string | null; size?: "sm" | "md" }) {
  const Icon = ICON_OPTIONS.find((o) => o.value === icon)?.Icon ?? Boxes;
  const tile = COLOR_OPTIONS.find((c) => c.value === color)?.tile ?? "bg-muted text-muted-foreground";
  return (
    <div aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-lg", size === "sm" ? "h-7 w-7" : "h-8 w-8", tile)}>
      <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
    </div>
  );
}

export function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Icon" className="flex flex-wrap gap-1">
      {ICON_OPTIONS.map(({ value: v, label, Icon }) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} aria-label={label} title={label} onClick={() => onChange(v)}
          className={cn("flex h-8 w-8 items-center justify-center rounded-md border transition-colors",
            value === v ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground")}>
          <Icon className="h-4 w-4" />
        </button>
      ))}
    </div>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-1.5">
      {COLOR_OPTIONS.map((c) => (
        <button key={c.value} type="button" role="radio" aria-checked={value === c.value} aria-label={c.value} title={c.value} onClick={() => onChange(c.value)}
          className={cn("h-6 w-6 rounded-full transition-all", c.swatch, value === c.value ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : "opacity-60 hover:opacity-100")} />
      ))}
    </div>
  );
}

export type EnvTab = "knowledge" | "skills" | "integrations" | "variables" | "settings";

export const ENV_TABS: { key: EnvTab; label: string; icon: React.ReactNode }[] = [
  { key: "integrations", label: "Integrations", icon: <Plug className="h-3.5 w-3.5" /> },
  { key: "knowledge", label: "Knowledge", icon: <Brain className="h-3.5 w-3.5" /> },
  { key: "skills", label: "Skills", icon: <Sparkles className="h-3.5 w-3.5" /> },
  { key: "variables", label: "Variables", icon: <Key className="h-3.5 w-3.5" /> },
  { key: "settings", label: "Settings", icon: <Boxes className="h-3.5 w-3.5" /> },
];

export const ENV_PANEL_MODE_KEY = "doable:env-panel-mode";

// ─── Inline Edit ────────────────────────────────────────────

export function InlineEdit({
  value, onSave, multiline, placeholder, className,
}: {
  value: string;
  onSave: (val: string) => Promise<void>;
  multiline?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setDraft(value); }, [value]);

  const commit = async () => {
    if (draft === value) { setEditing(false); return; }
    setSaving(true);
    try { await onSave(draft); setEditing(false); } catch { /* the panel shows the error */ } finally { setSaving(false); }
  };

  if (!editing) {
    return (
      <button onClick={() => setEditing(true)} className={cn("group/edit flex items-center gap-1 text-left rounded px-1 -mx-1 hover:bg-muted/60 min-w-0", className)} title="Edit">
        <span className="truncate">{value || <span className="text-muted-foreground italic">{placeholder ?? "Empty"}</span>}</span>
        <Pencil className="h-2.5 w-2.5 shrink-0 text-muted-foreground/40 opacity-0 group-hover/edit:opacity-100" />
      </button>
    );
  }

  if (multiline) {
    return (
      <div className="space-y-1">
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus rows={4}
          className="w-full rounded-md border border-ring bg-background px-2 py-1 text-xs font-mono outline-none resize-none"
          onKeyDown={(e) => { if (e.key === "Escape") setEditing(false); }} />
        <div className="flex justify-end gap-1">
          <button onClick={() => setEditing(false)} aria-label="Cancel" className="rounded p-0.5 hover:bg-muted"><X className="h-3 w-3" /></button>
          <button onClick={commit} disabled={saving} aria-label="Save" className="rounded bg-primary p-0.5 text-primary-foreground disabled:opacity-50">
            {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus
        className="flex-1 rounded border border-ring bg-background px-1.5 py-0.5 text-xs outline-none min-w-0"
        onKeyDown={(e) => { if (e.key === "Enter") void commit(); if (e.key === "Escape") setEditing(false); }} />
      <button onClick={() => setEditing(false)} aria-label="Cancel" className="rounded p-0.5 hover:bg-muted"><X className="h-3 w-3" /></button>
      <button onClick={commit} disabled={saving} aria-label="Save" className="rounded bg-primary p-0.5 text-primary-foreground disabled:opacity-50">
        {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
      </button>
    </div>
  );
}

// ─── Scope Badge ────────────────────────────────────────────

export const SCOPE_LABELS: Record<string, string> = { workspace: "Workspace", project: "App", user: "Personal" };

export function ScopeBadge({ scope }: { scope: string }) {
  return (
    <Badge variant="outline" className="border-border px-1.5 py-0 text-[10px] text-muted-foreground">
      {SCOPE_LABELS[scope] ?? scope}
    </Badge>
  );
}

// ─── Item List ──────────────────────────────────────────────

export function ItemList({ title, icon, items, emptyMessage, onRemove }: {
  title: string; icon: React.ReactNode; items: { name: string; sub: string }[];
  emptyMessage?: string; onRemove?: (index: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-1">
        {icon} {title} <span className="text-[10px]">({items.length})</span>
      </div>
      {items.length === 0 ? (
        <p className="pl-5 text-[11px] italic text-muted-foreground">{emptyMessage ?? "None yet"}</p>
      ) : (
        <div className="pl-1 space-y-0.5">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-2 px-2 py-1 text-xs group">
              <span className="font-medium truncate">{item.name}</span>
              <span className="text-[10px] text-muted-foreground truncate ml-auto max-w-[120px]">{item.sub}</span>
              {onRemove && (
                <button onClick={() => onRemove(i)} className="p-0.5 text-muted-foreground opacity-0 transition-all hover:text-danger focus-visible:opacity-100 group-hover:opacity-100" aria-label={`Remove ${item.name}`} title="Remove">
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Ref Picker ─────────────────────────────────────────────

export function RefPicker<T extends { id: string }>({
  title, icon, available, included, getLabel, getSubLabel, onAdd, onRemove,
}: {
  title: string; icon: React.ReactNode;
  available: T[]; included: T[];
  getLabel: (item: T) => string; getSubLabel?: (item: T) => string;
  onAdd: (id: string) => Promise<void>; onRemove: (id: string) => Promise<void>;
}) {
  const [showPicker, setShowPicker] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const includedIds = new Set(included.map((i) => i.id));
  const notIncluded = available.filter((a) => !includedIds.has(a.id));

  const handleToggle = async (id: string, isIncluded: boolean) => {
    setBusy(id);
    try { if (isIncluded) await onRemove(id); else await onAdd(id); } catch { /* the panel shows the error */ } finally { setBusy(null); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          {icon} {title} <span className="text-[10px]">({included.length})</span>
        </div>
        <button onClick={() => setShowPicker(!showPicker)}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted hover:text-foreground">
          {showPicker ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
          {showPicker ? "Done" : "Edit"}
        </button>
      </div>

      {!showPicker ? (
        included.length === 0 ? (
          <p className="pl-5 text-[11px] italic text-muted-foreground">None selected</p>
        ) : (
          <div className="space-y-0.5 pl-1">
            {included.map((item) => (
              <div key={item.id} className="flex items-center gap-2 px-2 py-1 text-xs rounded hover:bg-muted/40 group">
                <span className="font-medium truncate flex-1">{getLabel(item)}</span>
                {getSubLabel && <span className="text-[10px] text-muted-foreground truncate max-w-[100px]">{getSubLabel(item)}</span>}
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="max-h-48 space-y-0.5 overflow-y-auto rounded-md border border-border bg-muted/10 p-2">
          {available.length === 0 ? (
            <p className="py-2 text-center text-[11px] italic text-muted-foreground">
              This workspace has no {title.toLowerCase()} yet.
            </p>
          ) : (
            available.map((item) => {
              const isIn = includedIds.has(item.id);
              const isBusy = busy === item.id;
              return (
                <button key={item.id} onClick={() => void handleToggle(item.id, isIn)} disabled={isBusy}
                  className={cn("flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs text-left transition-colors",
                    isIn ? "bg-primary/10 text-foreground" : "hover:bg-muted/60 text-muted-foreground")}>
                  {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                    : isIn ? <CheckSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
                    : <Square className="h-3.5 w-3.5 shrink-0" />}
                  <span className="font-medium truncate">{getLabel(item)}</span>
                  {getSubLabel && <span className="text-[10px] text-muted-foreground truncate ml-auto">{getSubLabel(item)}</span>}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
