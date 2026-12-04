"use client";

import type React from "react";
import {
  Brain,
  FileText,
  BookOpen,
  Lightbulb,
  Heart,
  Clock,
  User,
  Map,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ──────────────────────────────────────────────────

export interface ProjectSettingsProps {
  projectId: string;
}

export type Tab =
  | "general"
  | "integrations"
  | "mcp"
  | "skills"
  | "context"
  | "security"
  | "doable-ai"
  | "domain"
  | "environments"
  | "database"
  | "danger";

export interface ContextFile {
  filename: string;
  content: string;
  updatedAt: string;
}

export interface ContextStats {
  totalFiles: number;
  totalChars: number;
  estimatedTokens: number;
  budgetUsedPercent: number;
}

// ─── Constants ──────────────────────────────────────────────

export const TABS: { id: Tab; label: string }[] = [
  { id: "general", label: "General" },
  { id: "database", label: "Database" },
  { id: "integrations", label: "Integrations" },
  { id: "mcp", label: "MCP servers" },
  { id: "skills", label: "Skills and rules" },
  { id: "context", label: "Knowledge" },
  { id: "doable-ai", label: "AI" },
  { id: "security", label: "Security" },
  { id: "domain", label: "Domain" },
  { id: "environments", label: "Environments" },
  { id: "danger", label: "Danger zone" },
];

export const FILE_ICONS: Record<string, typeof FileText> = {
  "identity.md": BookOpen,
  "knowledge.md": Brain,
  "instructions.md": Lightbulb,
  "soul.md": Heart,
  "memory.md": Clock,
  "user.md": User,
  "plan.md": Map,
};

/** The published address, only when it is a web URL we can safely link to. */
export function publishedUrl(project: { published_url: string | null }): string | null {
  const url = project.published_url;
  return url && /^https?:\/\//i.test(url) ? url : null;
}

// ─── Section Card ───────────────────────────────────────────

export function SectionCard({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-border bg-card p-4 sm:p-6", className)}>
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}

// ─── Info Item ──────────────────────────────────────────────

export function InfoItem({
  icon: Icon,
  label,
  value,
  mono,
  badge,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  mono?: boolean;
  badge?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-muted/30 p-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {badge ? (
          <span className="mt-0.5 inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium capitalize text-primary">
            {value}
          </span>
        ) : (
          <p
            className={cn(
              "mt-0.5 truncate text-sm text-foreground",
              mono && "font-mono text-xs"
            )}
            title={value}
          >
            {value}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Loading Skeleton ───────────────────────────────────────

export function SettingsLoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex gap-1 overflow-hidden border-b border-border pb-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-8 w-24 shrink-0 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
      <div className="space-y-4 rounded-xl border border-border p-4 sm:p-6">
        <div className="h-6 w-40 animate-pulse rounded bg-muted" />
        <div className="space-y-3">
          <div className="h-10 animate-pulse rounded-md bg-muted" />
          <div className="h-10 animate-pulse rounded-md bg-muted" />
          <div className="h-24 animate-pulse rounded-md bg-muted" />
        </div>
      </div>
    </div>
  );
}
