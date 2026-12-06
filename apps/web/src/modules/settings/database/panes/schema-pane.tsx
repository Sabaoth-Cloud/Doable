"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, ChevronRight, ChevronDown, ShieldCheck, ShieldAlert } from "lucide-react";
import { SectionCard } from "@/modules/settings/components/project-settings-shared";
import type { DataTokenState } from "../hooks/use-data-token";
import { enableRls, type SchemaResult, type TableSchema } from "../api";

interface SchemaPaneProps {
  projectId: string;
  tokenState: DataTokenState;
}

const IDENTITY_COLS = ["created_by", "owner_id", "user_id"];
const hasIdentityCol = (t: TableSchema): boolean =>
  t.columns.some((c) => IDENTITY_COLS.includes(c.name));

export function SchemaPane({ projectId, tokenState }: SchemaPaneProps) {
  const { client, loading: tokenLoading, error: tokenError } = tokenState;
  const [schema, setSchema] = useState<SchemaResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [expandedTables, setExpandedTables] = useState<Set<string>>(new Set());
  const [rlsBusy, setRlsBusy] = useState<string | null>(null);

  const loadSchema = useCallback(() => {
    if (!client) return;
    setLoading(true);
    client
      .schema()
      .then((s) => {
        setSchema(s);
        setError(null);
        setSelectedName((cur) => cur ?? s.tables[0]?.name ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load the schema."))
      .finally(() => setLoading(false));
  }, [client]);

  useEffect(() => { loadSchema(); }, [loadSchema]);

  async function doEnableRls(table: string): Promise<void> {
    setRlsBusy(table);
    setError(null);
    try {
      await enableRls(projectId, table);
      loadSchema();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't turn on row-level security.");
    } finally {
      setRlsBusy(null);
    }
  }

  if (tokenLoading || loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (tokenError ?? error) {
    return (
      <SectionCard title="Schema">
        <p role="alert" className="text-sm text-danger">{tokenError ?? error}</p>
      </SectionCard>
    );
  }

  const tables = schema?.tables ?? [];

  if (tables.length === 0) {
    return (
      <SectionCard title="Schema" description="Tables, columns, indexes, and row-level security.">
        <p className="text-sm text-muted-foreground">No tables found. Ask the AI to create your schema.</p>
      </SectionCard>
    );
  }

  const selected = tables.find((t) => t.name === selectedName) ?? null;

  return (
    <SectionCard title="Schema" description="Tables, columns, indexes, and row-level security.">
      <div className="flex flex-col gap-4 sm:flex-row">
        {/* Table list */}
        <div className="space-y-1 border-b border-border pb-4 sm:w-52 sm:shrink-0 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
          {tables.map((t) => {
            const open = expandedTables.has(t.name);
            return (
              <button
                key={t.name}
                onClick={() => {
                  setSelectedName(t.name);
                  setExpandedTables((prev) => {
                    const next = new Set(prev);
                    if (open) next.delete(t.name); else next.add(t.name);
                    return next;
                  });
                }}
                aria-pressed={selectedName === t.name}
                className={`flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm text-foreground transition-colors ${
                  selectedName === t.name ? "bg-muted font-medium" : "hover:bg-muted/50"
                }`}
              >
                {open ? <ChevronDown className="h-3 w-3 shrink-0" /> : <ChevronRight className="h-3 w-3 shrink-0" />}
                {/* RLS status at a glance */}
                {t.rls_enabled
                  ? <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-success" aria-label="RLS on" />
                  : <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-warning" aria-label="RLS off" />}
                <span className="truncate">{t.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">{t.rowCount}</span>
              </button>
            );
          })}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="flex-1 min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="break-all text-sm font-semibold text-foreground">{selected.name}</h3>
              {/* RLS status badge */}
              {selected.rls_enabled ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-medium text-success">
                  <ShieldCheck className="h-3 w-3" /> RLS on
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-medium text-warning">
                  <ShieldAlert className="h-3 w-3" /> RLS off
                </span>
              )}
              {!selected.rls_enabled && (
                hasIdentityCol(selected) ? (
                  <button
                    onClick={() => void doEnableRls(selected.name)}
                    disabled={rlsBusy === selected.name}
                    className="inline-flex items-center gap-1.5 rounded-md border border-success/40 px-2.5 py-1 text-xs font-medium text-success transition-colors hover:bg-success/10 disabled:opacity-50"
                  >
                    {rlsBusy === selected.name && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <ShieldCheck className="h-3.5 w-3.5" /> Turn on RLS
                  </button>
                ) : (
                  <span className="text-[11px] text-muted-foreground">
                    Add a created_by or owner_id column to turn on RLS.
                  </span>
                )
              )}
            </div>

            {/* Columns */}
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">Columns</p>
              <div className="overflow-x-auto">
              <table className="w-full text-xs text-foreground">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="pb-1 text-left font-medium">Name</th>
                    <th className="pb-1 text-left font-medium">Type</th>
                    <th className="pb-1 text-left font-medium">Flags</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.columns.map((col) => (
                    <tr key={col.name} className="border-b border-muted/40">
                      <td className="py-1 pr-3 font-mono">{col.name}</td>
                      <td className="py-1 pr-3 text-muted-foreground">{col.type}</td>
                      <td className="py-1 space-x-1">
                        {!col.nullable && <span className="rounded bg-muted px-1">NOT NULL</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            {/* Indexes */}
            {selected.indexes.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Indexes ({selected.indexes.length})
                </p>
                <ul className="space-y-0.5">
                  {selected.indexes.map((indexdef) => {
                    const name = indexdef.match(/INDEX (\w+)/i)?.[1] ?? indexdef;
                    const unique = /UNIQUE INDEX/i.test(indexdef);
                    return (
                      <li key={indexdef} className="flex min-w-0 items-center gap-2 text-xs text-foreground">
                        <span className="font-mono">{name}</span>
                        {unique && <span className="rounded bg-muted px-1 text-muted-foreground">UNIQUE</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Policies */}
            <div>
              <p className="mb-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Policies ({selected.policies.length})
              </p>
              {selected.policies.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {selected.rls_enabled ? "No policies. RLS is on, so every row stays hidden until a policy allows access." : "No policies. This table has no row-level security."}
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {selected.policies.map((pol) => (
                    <li key={pol.name} className="flex min-w-0 items-center gap-2 text-xs text-foreground">
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-success" />
                      <span className="font-mono">{pol.name}</span>
                      <span className="text-muted-foreground">{pol.command}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
