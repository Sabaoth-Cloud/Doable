import type { ApiProject } from "@/lib/api";

// ─── View / Filter Types ────────────────────────────────────

export type ViewMode = "grid" | "list";
export type StatusFilter = "all" | "published" | "draft" | "error";
export type SortKey = "name" | "updated_at" | "created_at" | "status";
export type SortDir = "asc" | "desc";

// ─── Constants ──────────────────────────────────────────────

export const VIEW_MODE_KEY = "doable_dashboard_view";

export const STATUS_STYLES: Record<string, { label: string; className: string }> = {
  published: {
    label: "Live",
    className: "border-success/30 bg-success/10 text-success",
  },
  draft: { label: "Draft", className: "border-border bg-muted text-muted-foreground" },
  creating: { label: "Building", className: "border-border bg-accent text-accent-foreground" },
  error: { label: "Error", className: "border-danger/30 bg-danger/10 text-danger" },
};

export const DASHBOARD_SUGGESTIONS = [
  "Build a SaaS landing page with pricing",
  "Create a portfolio website with animations",
  "Design a task management app",
  "Make an e-commerce store with checkout",
  "Build a social media dashboard",
  "Create a recipe sharing platform",
  "Design a fitness tracking app",
  "Build a blog with markdown support",
  "Create a real-time chat application",
  "Make an invoice management system",
];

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
