"use client";

import { useState, useCallback, useEffect } from "react";
import { apiFetch } from "@/lib/api";

// ─── Types ──────────────────────────────────────────────────

interface SyncStatus {
  connected: boolean;
  status: string;
  lastSyncedAt: string | null;
  repoUrl: string | null;
  branch: string;
  repoOwner: string | null;
  repoName: string | null;
}

interface CommitEntry {
  id: string;
  sha: string;
  message: string;
  author: string;
  branch: string;
  direction: "push" | "pull";
  createdAt: string;
}

interface GitHubSettingsProps {
  projectId: string;
}

// ─── Component ──────────────────────────────────────────────

export function GitHubSettings({ projectId }: GitHubSettingsProps) {
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [commits, setCommits] = useState<CommitEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [pushing, setPushing] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [commitMessage, setCommitMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchJson = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> =>
      (await apiFetch<{ data: T }>(`/projects/${projectId}/github${path}`, init)).data,
    [projectId]
  );

  // ─── Load status ──────────────────────────────────────────

  const loadStatus = useCallback(async () => {
    try {
      const data = await fetchJson<SyncStatus>(
        "/status"
      );
      setStatus(data);
    } catch {
      // Not connected
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, [fetchJson, projectId]);

  // ─── Load commit history ──────────────────────────────────

  const loadCommits = useCallback(async () => {
    try {
      const data = await fetchJson<{
        commits: CommitEntry[];
        total: number;
      }>("/commits");
      setCommits(data.commits);
    } catch {
      // Silently fail
    }
  }, [fetchJson, projectId]);

  useEffect(() => {
    void loadStatus();
    void loadCommits();
  }, [loadStatus, loadCommits]);

  // ─── Push ─────────────────────────────────────────────────

  const handlePush = useCallback(async (force = false) => {
    if (!commitMessage.trim()) return;

    setPushing(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const result = await fetchJson<{ filesChanged: number; commitSha: string }>(
        "/push",
        {
          method: "POST",
          body: JSON.stringify({
            message: commitMessage,
            projectPath: `/projects/${projectId}/files`,
            force,
          }),
        }
      );

      setCommitMessage("");
      setSuccessMessage(
        `Pushed ${result.filesChanged} files (${result.commitSha.slice(0, 7)}).`
      );
      await loadStatus();
      await loadCommits();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Push failed";
      setError(message);
    } finally {
      setPushing(false);
    }
  }, [commitMessage, fetchJson, projectId, loadStatus, loadCommits]);

  // ─── Pull ─────────────────────────────────────────────────

  const handlePull = useCallback(async () => {
    setPulling(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const result = await fetchJson<{ filesChanged: number }>(
        "/pull",
        {
          method: "POST",
          body: JSON.stringify({
            projectPath: `/projects/${projectId}/files`,
          }),
        }
      );

      setSuccessMessage(`Pulled ${result.filesChanged} files.`);
      await loadStatus();
      await loadCommits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pull failed");
    } finally {
      setPulling(false);
    }
  }, [fetchJson, projectId, loadStatus, loadCommits]);

  // ─── Disconnect ───────────────────────────────────────────

  const handleDisconnect = useCallback(async () => {
    if (!window.confirm("Disconnect this app from its GitHub repository?")) return;
    setError(null);
    try {
      await fetchJson("/connect", {
        method: "DELETE",
      });
      setStatus(null);
      setCommits([]);
      setSuccessMessage("Disconnected from GitHub.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Disconnect failed");
    }
  }, [fetchJson, projectId]);

  // ─── Render ───────────────────────────────────────────────

  if (loading) {
    return (
      <div className="rounded-lg border border-border p-6">
        <p className="text-sm text-muted-foreground">Loading</p>
      </div>
    );
  }

  const isDiverged = status?.status === "diverged" || status?.status === "conflict";

  return (
    <div className="space-y-4">
      {/* Status messages */}
      {error && (
        <div role="alert" className="rounded-md border border-danger/30 bg-danger/10 p-3">
          <p className="text-sm text-danger">{error}</p>
          {isDiverged && (
            <button
              className="mt-2 rounded-md border border-danger/40 px-3 py-1 text-xs font-medium text-danger hover:bg-danger/10"
              onClick={() => void handlePush(true)}
              disabled={pushing || !commitMessage.trim()}
            >
              Force push (replaces the code on GitHub)
            </button>
          )}
        </div>
      )}

      {successMessage && (
        <div role="status" className="rounded-md border border-success/30 bg-success/10 p-3">
          <p className="text-sm text-success">{successMessage}</p>
        </div>
      )}

      {!status?.connected ? (
        /* Not connected state */
        <div className="rounded-lg border border-dashed border-border p-6 text-center sm:p-8">
          <h4 className="text-sm font-medium text-foreground">Not connected</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Connect this app from the GitHub button in the editor toolbar.
          </p>
        </div>
      ) : (
        /* Connected state */
        <>
          {/* Connection info */}
          <div className="rounded-lg border border-border p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">Connected repository</p>
                {status.repoUrl && (
                  <a
                    href={status.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block break-all text-sm text-foreground underline underline-offset-2"
                  >
                    {status.repoOwner}/{status.repoName}
                  </a>
                )}
              </div>
              <div className="sm:text-right">
                <div className="flex items-center gap-2 sm:justify-end">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      status.status === "synced"
                        ? "bg-success"
                        : status.status === "behind"
                          ? "bg-warning"
                          : status.status === "diverged" || status.status === "conflict"
                            ? "bg-danger"
                            : "bg-muted-foreground"
                    }`}
                  />
                  <span className="text-xs font-medium capitalize text-foreground">
                    {status.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Branch: {status.branch}
                </p>
              </div>
            </div>

            {status.lastSyncedAt && (
              <p className="mt-2 text-xs text-muted-foreground">
                Last synced {new Date(status.lastSyncedAt).toLocaleString()}
              </p>
            )}
          </div>

          {/* Push */}
          <div className="rounded-lg border border-border p-4">
            <h4 className="text-sm font-medium text-foreground">Push to GitHub</h4>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                aria-label="Commit message"
                placeholder="Describe what changed"
                className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handlePush();
                }}
              />
              <button
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                onClick={() => void handlePush()}
                disabled={pushing || !commitMessage.trim()}
              >
                {pushing ? "Pushing" : "Push"}
              </button>
            </div>
          </div>

          {/* Pull */}
          <div className="rounded-lg border border-border p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="text-sm font-medium text-foreground">Pull from GitHub</h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  Bring in the latest changes from the repository.
                </p>
              </div>
              <button
                className="self-start rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-50"
                onClick={() => void handlePull()}
                disabled={pulling}
              >
                {pulling ? "Pulling" : "Pull"}
              </button>
            </div>
          </div>

          {/* Commit history */}
          {commits.length > 0 && (
            <div className="rounded-lg border border-border p-4">
              <h4 className="mb-3 text-sm font-medium text-foreground">Recent syncs</h4>
              <div className="space-y-1">
                {commits.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-foreground">{c.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.sha.slice(0, 7)} by {c.author},{" "}
                        {new Date(c.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        c.direction === "push"
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {c.direction}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Disconnect */}
          <div className="flex flex-col gap-3 rounded-lg border border-danger/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="text-sm font-medium text-foreground">
                Disconnect repository
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Removes the link only. Your code stays where it is.
              </p>
            </div>
            <button
              className="self-start rounded-md border border-danger/40 px-4 py-2 text-sm font-medium text-danger hover:bg-danger/10"
              onClick={() => void handleDisconnect()}
            >
              Disconnect
            </button>
          </div>
        </>
      )}
    </div>
  );
}
