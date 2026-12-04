import type { ApiProject } from "@/lib/api";

// ─── View / Filter Types ────────────────────────────────────

export type ViewMode = "grid" | "list";
export type StatusFilter = "all" | "published" | "draft" | "error";
export type SortKey = "name" | "updated_at" | "created_at" | "status";
export type SortDir = "asc" | "desc";

// ─── Constants ──────────────────────────────────────────────

export const VIEW_MODE_KEY = "doable_dashboard_view";

export const TEMPLATE_CATEGORY_COLORS: Record<string, { bg: string; accent: string; highlight: string }> = {
  dashboard: { bg: "bg-blue-50", accent: "bg-blue-100", highlight: "bg-blue-200" },
  marketing: { bg: "bg-amber-50", accent: "bg-amber-100", highlight: "bg-amber-200" },
  ecommerce: { bg: "bg-emerald-50", accent: "bg-emerald-100", highlight: "bg-emerald-200" },
  blog: { bg: "bg-rose-50", accent: "bg-rose-100", highlight: "bg-rose-200" },
  social: { bg: "bg-brand-50", accent: "bg-brand-100", highlight: "bg-brand-200" },
  productivity: { bg: "bg-cyan-50", accent: "bg-cyan-100", highlight: "bg-cyan-200" },
  portfolio: { bg: "bg-indigo-50", accent: "bg-indigo-100", highlight: "bg-indigo-200" },
};

export const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  published: {
    label: "Live",
    className: "border-emerald-600/20 bg-emerald-50 text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  draft: { label: "Draft", className: "border-border bg-muted text-muted-foreground" },
  creating: { label: "Building", className: "border-border bg-accent text-accent-foreground" },
  error: { label: "Error", className: "border-destructive/30 bg-destructive/10 text-destructive dark:text-red-300" },
};

export const DASHBOARD_SUGGESTIONS = [
  "Build a SaaS landing page with pricing...",
  "Create a portfolio website with animations...",
  "Design a task management app...",
  "Make an e-commerce store with checkout...",
  "Build a social media dashboard...",
  "Create a recipe sharing platform...",
  "Design a fitness tracking app...",
  "Build a blog with markdown support...",
  "Create a real-time chat application...",
  "Make an invoice management system...",
];

// ─── Helper Functions ───────────────────────────────────────

export function getTemplateCategoryColors(category: string) {
  return TEMPLATE_CATEGORY_COLORS[category] ?? { bg: "bg-gray-50", accent: "bg-gray-100", highlight: "bg-gray-200" };
}

export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHours = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);

  if (diffSec < 60) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffWeeks < 5) return `${diffWeeks}w ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
