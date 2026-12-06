"use client";

import { useState } from "react";
import {
  Trash2,
  Loader2,
  Save,
  X,
  ChevronDown,
  ChevronRight,
  Pencil,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ScopeBadge } from "@/modules/environments/env-shared";
import type { Skill, Rule } from "../hooks/use-skills-rules";

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);
const FIELD = "w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring placeholder:text-muted-foreground";

// ─── Inline Edit ───────────────────────────────────────

export function InlineEdit({
  value,
  onSave,
  multiline,
  placeholder,
  className,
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
  const [error, setError] = useState<string | null>(null);

  const commit = async () => {
    if (draft === value) { setEditing(false); return; }
    setSaving(true);
    setError(null);
    try { await onSave(draft); setEditing(false); } catch (err) { setError(message(err, "Couldn't save. Try again.")); } finally { setSaving(false); }
  };
  const cancel = () => { setEditing(false); setError(null); };

  if (!editing) {
    return (
      <button onClick={() => { setDraft(value); setEditing(true); }} className={cn("group/edit -mx-1 flex min-w-0 items-center gap-1 rounded px-1 text-left text-foreground hover:bg-muted/60", className)} title="Select to edit">
        <span className={multiline ? "whitespace-pre-wrap break-words" : "truncate"}>{value || <span className="italic text-muted-foreground">{placeholder ?? "Empty"}</span>}</span>
        <Pencil className="h-2.5 w-2.5 shrink-0 text-muted-foreground/40 opacity-0 group-hover/edit:opacity-100" />
      </button>
    );
  }

  if (multiline) {
    return (
      <div className="space-y-1">
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus rows={6} aria-label={placeholder}
          className="w-full resize-y rounded-md border border-ring bg-background px-2 py-1 font-mono text-xs text-foreground outline-none"
          onKeyDown={(e) => { if (e.key === "Escape") cancel(); }} />
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        <div className="flex justify-end gap-1">
          <button onClick={cancel} aria-label="Cancel" className="rounded p-1 hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
          <button onClick={commit} disabled={saving} aria-label="Save" className="rounded bg-primary p-1 text-primary-foreground disabled:opacity-50">
            {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus aria-label={placeholder}
          className="min-w-0 flex-1 rounded border border-ring bg-background px-1.5 py-0.5 text-xs text-foreground outline-none"
          onKeyDown={(e) => { if (e.key === "Enter") void commit(); if (e.key === "Escape") cancel(); }} />
        <button onClick={cancel} aria-label="Cancel" className="rounded p-1 hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
        <button onClick={commit} disabled={saving} aria-label="Save" className="rounded bg-primary p-1 text-primary-foreground disabled:opacity-50">
          {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

// ─── Skill Card ────────────────────────────────────────

export function SkillCard({
  skill,
  onUpdate,
  onDelete,
}: {
  skill: Skill;
  onUpdate: (id: string, content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try { await onDelete(skill.id); } catch (err) { setError(message(err, "Couldn't delete this skill. Try again.")); } finally { setDeleting(false); setConfirmDelete(false); }
  };

  return (
    <div className="rounded-lg border border-border bg-card transition-colors hover:border-muted-foreground/30">
      <button
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
      >
        {expanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-foreground">{skill.skill_name}</span>
            <ScopeBadge scope={skill.scope} />
          </div>
          {!expanded && (
            <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{skill.skill_content}</p>
          )}
        </div>
      </button>

      {expanded && (
        <div className="space-y-2 border-t border-border px-3 py-2.5">
          <InlineEdit
            value={skill.skill_content}
            onSave={async (val) => onUpdate(skill.id, val)}
            multiline
            placeholder="Skill content"
            className="text-xs"
          />
          {error && <p role="alert" className="text-xs text-danger">{error}</p>}
          <div className="flex justify-end">
            {confirmDelete ? (
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <span className="text-xs text-muted-foreground">Delete this skill?</span>
                <button onClick={() => setConfirmDelete(false)} className="rounded border border-border px-2 py-0.5 text-xs hover:bg-muted">Cancel</button>
                <button onClick={handleDelete} disabled={deleting}
                  className="flex items-center gap-1 rounded bg-destructive px-2 py-0.5 text-xs text-destructive-foreground disabled:opacity-50">
                  {deleting && <Loader2 className="h-3 w-3 animate-spin" />} Delete
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1 rounded px-2 py-0.5 text-xs text-muted-foreground hover:bg-danger/10 hover:text-danger">
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Create Skill Form ─────────────────────────────────

export function CreateSkillForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (data: { skillName: string; skillContent: string }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!name.trim() || !content.trim()) return;
    setSaving(true);
    setError(null);
    try { await onSubmit({ skillName: name.trim(), skillContent: content.trim() }); } catch (err) { setError(message(err, "Couldn't create this skill. Try again.")); } finally { setSaving(false); }
  };

  return (
    <div className="rounded-lg border border-border bg-muted/30">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="text-xs font-semibold text-foreground">New skill</span>
        <button onClick={onCancel} aria-label="Close" className="rounded-md p-1 hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="space-y-3 p-3">
        <div>
          <label htmlFor="skill-name" className="mb-1 block text-xs font-medium text-muted-foreground">Name</label>
          <input id="skill-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Form validation" autoFocus className={FIELD} />
        </div>
        <div>
          <label htmlFor="skill-content" className="mb-1 block text-xs font-medium text-muted-foreground">Content</label>
          <textarea id="skill-content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="What should the AI know or be able to do?" rows={5} className={cn(FIELD, "resize-y font-mono")} />
        </div>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted">Cancel</button>
          <button onClick={handleSubmit} disabled={saving || !name.trim() || !content.trim()}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {saving && <Loader2 className="h-3 w-3 animate-spin" />}
            <Save className="h-3 w-3" /> Create
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Rule Card ─────────────────────────────────────────

export function RuleCard({
  rule,
  onUpdate,
  onDelete,
}: {
  rule: Rule;
  onUpdate: (id: string, content: string, filePatterns?: string[]) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editingPatterns, setEditingPatterns] = useState(false);
  const [patternsDraft, setPatternsDraft] = useState(rule.file_patterns.join(", "));
  const [savingPatterns, setSavingPatterns] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try { await onDelete(rule.id); } catch (err) { setError(message(err, "Couldn't delete this rule. Try again.")); } finally { setDeleting(false); setConfirmDelete(false); }
  };

  const handleSavePatterns = async () => {
    const patterns = patternsDraft.split(",").map((p) => p.trim()).filter(Boolean);
    setSavingPatterns(true);
    setError(null);
    try { await onUpdate(rule.id, rule.content, patterns); setEditingPatterns(false); } catch (err) { setError(message(err, "Couldn't save the file patterns. Try again.")); } finally { setSavingPatterns(false); }
  };

  return (
    <div className="rounded-lg border border-border bg-card transition-colors hover:border-muted-foreground/30">
      <button
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
      >
        {expanded ? <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-foreground">{rule.rule_name}</span>
            <ScopeBadge scope={rule.scope} />
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {rule.file_patterns.length > 0 ? (
              rule.file_patterns.map((p) => (
                <Badge key={p} variant="secondary" className="text-[10px] font-mono">{p}</Badge>
              ))
            ) : (
              <span className="text-[10px] italic text-muted-foreground">Applies to all files</span>
            )}
          </div>
          {!expanded && (
            <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">{rule.content}</p>
          )}
        </div>
      </button>

      {expanded && (
        <div className="space-y-2 border-t border-border px-3 py-2.5">
          {/* File patterns editor */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span id={`rule-${rule.id}-patterns`} className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">File patterns</span>
              <button onClick={() => { setPatternsDraft(rule.file_patterns.join(", ")); setEditingPatterns(!editingPatterns); }}
                className="text-[10px] text-muted-foreground hover:text-foreground">
                {editingPatterns ? "Cancel" : "Edit"}
              </button>
            </div>
            {editingPatterns ? (
              <div className="flex items-center gap-1">
                <input type="text" value={patternsDraft} onChange={(e) => setPatternsDraft(e.target.value)} autoFocus
                  aria-labelledby={`rule-${rule.id}-patterns`}
                  placeholder="*.tsx, *.ts, src/**/*.js"
                  className="min-w-0 flex-1 rounded border border-ring bg-background px-1.5 py-0.5 font-mono text-xs text-foreground outline-none"
                  onKeyDown={(e) => { if (e.key === "Enter") void handleSavePatterns(); if (e.key === "Escape") setEditingPatterns(false); }} />
                <button onClick={handleSavePatterns} disabled={savingPatterns} aria-label="Save file patterns" className="rounded bg-primary p-1 text-primary-foreground disabled:opacity-50">
                  {savingPatterns ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {rule.file_patterns.length > 0 ? (
                  rule.file_patterns.map((p) => (
                    <Badge key={p} variant="secondary" className="text-[10px] font-mono">{p}</Badge>
                  ))
                ) : (
                  <span className="text-[10px] italic text-muted-foreground">None. This rule applies to all files.</span>
                )}
              </div>
            )}
          </div>

          {/* Content editor */}
          <div>
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">Content</span>
            <InlineEdit
              value={rule.content}
              onSave={async (val) => onUpdate(rule.id, val)}
              multiline
              placeholder="Rule content"
              className="text-xs mt-1"
            />
          </div>

          {error && <p role="alert" className="text-xs text-danger">{error}</p>}
          <div className="flex justify-end">
            {confirmDelete ? (
              <div className="flex flex-wrap items-center justify-end gap-1.5">
                <span className="text-xs text-muted-foreground">Delete this rule?</span>
                <button onClick={() => setConfirmDelete(false)} className="rounded border border-border px-2 py-0.5 text-xs hover:bg-muted">Cancel</button>
                <button onClick={handleDelete} disabled={deleting}
                  className="flex items-center gap-1 rounded bg-destructive px-2 py-0.5 text-xs text-destructive-foreground disabled:opacity-50">
                  {deleting && <Loader2 className="h-3 w-3 animate-spin" />} Delete
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1 rounded px-2 py-0.5 text-xs text-muted-foreground hover:bg-danger/10 hover:text-danger">
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Create Rule Form ──────────────────────────────────

export function CreateRuleForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (data: { ruleName: string; content: string; filePatterns: string[] }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [patterns, setPatterns] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!name.trim() || !content.trim()) return;
    const filePatterns = patterns.split(",").map((p) => p.trim()).filter(Boolean);
    setSaving(true);
    setError(null);
    try { await onSubmit({ ruleName: name.trim(), content: content.trim(), filePatterns }); } catch (err) { setError(message(err, "Couldn't create this rule. Try again.")); } finally { setSaving(false); }
  };

  return (
    <div className="rounded-lg border border-border bg-muted/30">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="text-xs font-semibold text-foreground">New rule</span>
        <button onClick={onCancel} aria-label="Close" className="rounded-md p-1 hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
      </div>
      <div className="space-y-3 p-3">
        <div>
          <label htmlFor="rule-name" className="mb-1 block text-xs font-medium text-muted-foreground">Name</label>
          <input id="rule-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: TypeScript conventions" autoFocus className={FIELD} />
        </div>
        <div>
          <label htmlFor="rule-patterns" className="mb-1 block text-xs font-medium text-muted-foreground">File patterns <span className="font-normal">(optional, separated by commas)</span></label>
          <input id="rule-patterns" type="text" value={patterns} onChange={(e) => setPatterns(e.target.value)} placeholder="*.tsx, *.ts, src/**/*.js" className={cn(FIELD, "font-mono")} />
        </div>
        <div>
          <label htmlFor="rule-content" className="mb-1 block text-xs font-medium text-muted-foreground">Content</label>
          <textarea id="rule-content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="What should the AI always or never do?" rows={5} className={cn(FIELD, "resize-y font-mono")} />
        </div>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted">Cancel</button>
          <button onClick={handleSubmit} disabled={saving || !name.trim() || !content.trim()}
            className="flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {saving && <Loader2 className="h-3 w-3 animate-spin" />}
            <Save className="h-3 w-3" /> Create
          </button>
        </div>
      </div>
    </div>
  );
}
