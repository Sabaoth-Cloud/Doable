"use client";

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { Search, Filter, Plug, ChevronDown, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useIntegrationCatalog,
  categoryLabel,
  type CatalogItem,
} from "./use-integration-catalog";
import { IntegrationCard } from "./integration-card";
import { IntegrationDetailSheet } from "./integration-detail-sheet";
import { ConnectFlow } from "./connect-flow";

// ─── Integration Catalog ───────────────────────────────────

const PAGE_SIZE = 24;

interface IntegrationCatalogProps {
  workspaceId: string;
  projectId?: string;
}

export function IntegrationCatalog({
  workspaceId,
  projectId,
}: IntegrationCatalogProps) {
  const {
    catalog,
    categories,
    connections,
    loading,
    error,
    search,
    setSearch,
    category,
    setCategory,
    connectedItems,
    availableItems,
    connect,
    disconnect,
    testConnection,
    getAuthorizationUrl,
    getEnhancedAuthUrl,
    getActions,
    refresh,
  } = useIntegrationCatalog(workspaceId);

  // UI state
  const [selectedItem, setSelectedItem] = useState<CatalogItem | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [connectItem, setConnectItem] = useState<CatalogItem | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);

  // Pagination: show PAGE_SIZE at a time for available items
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Reset pagination when search or category changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, category]);

  const visibleAvailable = useMemo(
    () => availableItems.slice(0, visibleCount),
    [availableItems, visibleCount]
  );
  const hasMore = visibleCount < availableItems.length;

  // Category pill scroll container
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleSelect = useCallback((item: CatalogItem) => {
    setSelectedItem(item);
    setSheetOpen(true);
  }, []);

  const handleConnect = useCallback((item: CatalogItem) => {
    setSheetOpen(false);
    setConnectItem(item);
    setConnectOpen(true);
  }, []);

  const handleConnectComplete = useCallback(
    async (
      integrationId: string,
      data: {
        scope?: string;
        credentials?: Record<string, unknown>;
        displayName?: string;
        projectId?: string;
      }
    ) => {
      await connect(integrationId, { ...data, projectId });
    },
    [connect, projectId]
  );

  const handleConnectFlowClose = useCallback(
    (open: boolean) => {
      setConnectOpen(open);
      if (!open) {
        refresh();
      }
    },
    [refresh]
  );

  const handleSheetClose = useCallback(() => setSheetOpen(false), []);

  // Search debounce
  const [searchInput, setSearchInput] = useState("");
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      setSearch(searchInput);
    }, 300);
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [searchInput, setSearch]);

  // All category pills
  const allCategories = [
    { key: null, label: "All" },
    ...categories.map((c) => ({
      key: c,
      label: categoryLabel(c),
    })),
  ];

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          aria-label="Search integrations"
          placeholder="Search integrations"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className={cn(
            "w-full rounded-lg border border-input bg-background py-2 pl-9 pr-8 text-sm text-foreground",
            "placeholder:text-muted-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
            "transition-colors"
          )}
        />
        {searchInput && (
          <button
            onClick={() => {
              setSearchInput("");
              setSearch("");
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 transition-colors hover:bg-muted"
          >
            <X className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        )}
      </div>

      {/* Category Pills */}
      {categories.length > 0 && (
        <div
          ref={scrollRef}
          role="group"
          aria-label="Filter by category"
          className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
        >
          {allCategories.map((cat) => (
            <button
              key={cat.key ?? "all"}
              aria-pressed={category === cat.key}
              onClick={() => setCategory(cat.key)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors",
                category === cat.key
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && catalog.length === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex items-start justify-between">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <Skeleton className="h-2 w-2 rounded-full" />
              </div>
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
              <div className="flex justify-between pt-1">
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-3 w-8" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Connected Section */}
      {!loading && connectedItems.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <span aria-hidden className="h-2 w-2 rounded-full bg-success" />
            <h4 className="text-xs font-semibold text-muted-foreground">Connected</h4>
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {connectedItems.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {connectedItems.map((item) => (
              <IntegrationCard
                key={item.id}
                item={item}
                onSelect={handleSelect}
                onConnect={handleConnect}
              />
            ))}
          </div>
        </div>
      )}

      {/* Available Section */}
      {!loading && availableItems.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <h4 className="text-xs font-semibold text-muted-foreground">Available</h4>
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {availableItems.length}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleAvailable.map((item) => (
              <IntegrationCard
                key={item.id}
                item={item}
                onSelect={handleSelect}
                onConnect={handleConnect}
              />
            ))}
          </div>
          {hasMore && (
            <div className="flex justify-center pt-4">
              <button
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className={cn(
                  "rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                  "border border-input text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                Show more ({availableItems.length - visibleCount} left)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Empty state */}
      {!loading && catalog.length === 0 && !error && (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <Plug className="h-8 w-8 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground mb-1">
            {search || category
              ? "No integrations match your search."
              : "No integrations available yet."}
          </p>
          <p className="max-w-[240px] text-xs text-muted-foreground">
            {search || category
              ? "Try another search or category."
              : "Integrations appear here once an admin turns them on."}
          </p>
        </div>
      )}

      {/* Detail Sheet */}
      <IntegrationDetailSheet
        item={selectedItem}
        connections={connections}
        open={sheetOpen}
        onClose={handleSheetClose}
        onConnect={handleConnect}
        onDisconnect={disconnect}
        onTestConnection={testConnection}
        onGetActions={getActions}
      />

      {/* Connect Flow */}
      <ConnectFlow
        item={connectItem}
        open={connectOpen}
        onOpenChange={handleConnectFlowClose}
        onConnect={handleConnectComplete}
        onGetAuthorizationUrl={getAuthorizationUrl}
        onGetEnhancedAuthUrl={getEnhancedAuthUrl}
        projectId={projectId}
      />
    </div>
  );
}
