"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import {
  apiDeleteProject,
  type ApiProject,
} from "@/lib/api";

// ═══════════════════════════════════════════════════════════════
// DANGER ZONE TAB
// ═══════════════════════════════════════════════════════════════

export function DangerTab({
  project,
  addToast,
}: {
  project: ApiProject;
  addToast: (type: "success" | "error", msg: string) => void;
}) {
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleDelete = async () => {
    if (deleteConfirm !== project.name) return;
    setDeleting(true);
    try {
      await apiDeleteProject(project.id);
      addToast("success", "App deleted.");
      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1000);
    } catch (err) {
      addToast("error", err instanceof Error ? err.message : "Couldn't delete the app. Try again.");
      setDeleting(false);
    }
  };

  return (
    <div className="rounded-xl border border-danger/30 bg-card p-4 sm:p-6">
      <div className="flex items-start gap-3">
        <Trash2 className="mt-1 h-5 w-5 shrink-0 text-danger" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-foreground">Delete this app</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Deletes the app, its files and its history.
            This can&apos;t be undone. Only workspace owners and admins can do this.
          </p>

          {!showDeleteDialog ? (
            <button
              onClick={() => setShowDeleteDialog(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90"
            >
              <Trash2 className="h-4 w-4" />
              Delete app
            </button>
          ) : (
            <div className="mt-4 rounded-lg border border-danger/20 bg-danger/5 p-4">
              <div className="space-y-2">
                <label htmlFor="delete-confirm" className="text-sm font-medium text-foreground">
                  Type <span className="break-all font-mono text-danger">{project.name}</span> to confirm
                </label>
                <input
                  id="delete-confirm"
                  type="text"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  autoComplete="off"
                  className="flex h-10 w-full rounded-md border border-danger/30 bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                  autoFocus
                />
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  onClick={() => void handleDelete()}
                  disabled={deleteConfirm !== project.name || deleting}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:pointer-events-none disabled:opacity-50"
                >
                  {deleting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  {deleting ? "Deleting" : "Delete forever"}
                </button>
                <button
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setDeleteConfirm("");
                  }}
                  className="rounded-md border border-border px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
