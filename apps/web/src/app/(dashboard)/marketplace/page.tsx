"use client";

import { useState, useEffect, use } from "react";
import { apiListWorkspaces, type ApiWorkspace } from "@/lib/api";
import { MarketplacePanel } from "@/modules/marketplace/marketplace-panel";
import { Loader2 } from "lucide-react";

export default function MarketplacePage({ searchParams }: { searchParams: Promise<{ search?: string | string[] }> }) {
  const { search } = use(searchParams);
  const [workspace, setWorkspace] = useState<ApiWorkspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiListWorkspaces();
        // Honor the workspace the sidebar has active so installs land
        // in the workspace the user expects.
        const activeId = localStorage.getItem("doable_active_workspace_id");
        const active = activeId ? res.data.find((w) => w.id === activeId) : null;
        setWorkspace(active ?? res.data[0] ?? null);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
        {error ? "Couldn't load your workspaces. Refresh to try again." : "You need a workspace to use the Marketplace."}
      </div>
    );
  }

  return <MarketplacePanel workspaceId={workspace.id} initialSearch={typeof search === "string" ? search : ""} />;
}
