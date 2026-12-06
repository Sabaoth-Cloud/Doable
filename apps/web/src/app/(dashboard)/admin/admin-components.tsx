"use client";

import { useState } from "react";
import { ToggleLeft, ToggleRight, ChevronDown } from "lucide-react";
import { PLAN_LABELS, ROLE_LABELS } from "@doable/shared";
import type { FeatureFlag } from "@/hooks/use-platform-admin";
import { PLAN_OPTIONS, ROLE_OPTIONS } from "./admin-shared";

// ─── Feature Row ────────────────────────────────────────────

export function FeatureRow({
  feature,
  onToggle,
  onUpdate,
}: {
  feature: FeatureFlag;
  onToggle: (key: string, enabled: boolean) => void;
  onUpdate: (key: string, data: Partial<Pick<FeatureFlag, "enabled" | "min_plan" | "min_role">>) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-border bg-card">
      <div className="flex items-center gap-3 px-4 py-3">
        <button onClick={() => onToggle(feature.feature_key, !feature.enabled)} className="shrink-0">
          {feature.enabled ? <ToggleRight className="h-6 w-6 text-primary" /> : <ToggleLeft className="h-6 w-6 text-muted-foreground" />}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium ${feature.enabled ? "text-foreground" : "text-muted-foreground"}`}>{feature.label}</span>
            <code className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">{feature.feature_key}</code>
          </div>
          {feature.description && <p className="text-xs text-muted-foreground mt-0.5">{feature.description}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {feature.min_plan && <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">{PLAN_LABELS[feature.min_plan]}+</span>}
          {feature.min_role && <span className="text-[10px] px-2 py-0.5 rounded-full bg-warning/10 border border-warning text-warning font-semibold dark:border-transparent dark:font-medium">{ROLE_LABELS[feature.min_role]}+</span>}
        </div>
        <button onClick={() => setExpanded(!expanded)} className="p-1 rounded hover:bg-accent text-muted-foreground hover:text-foreground transition-colors">
          <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      </div>
      {expanded && (
        <div className="border-t border-border px-4 py-3 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Min Plan:</label>
            <select value={feature.min_plan ?? ""} onChange={(e) => onUpdate(feature.feature_key, { min_plan: e.target.value || null })} className="rounded-md bg-background border border-input text-xs text-foreground px-2 py-1 outline-none focus:border-ring">
              {PLAN_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Min Role:</label>
            <select value={feature.min_role ?? ""} onChange={(e) => onUpdate(feature.feature_key, { min_role: e.target.value || null })} className="rounded-md bg-background border border-input text-xs text-foreground px-2 py-1 outline-none focus:border-ring">
              {ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
