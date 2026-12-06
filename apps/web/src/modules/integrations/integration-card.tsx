"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { categoryLabel as labelFor, type CatalogItem } from "./use-integration-catalog";

export function IntegrationLogo({ item, size = "md" }: { item: CatalogItem; size?: "md" | "lg" }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn("flex shrink-0 items-center justify-center overflow-hidden bg-muted", size === "lg" ? "h-12 w-12 rounded-xl" : "h-10 w-10 rounded-lg")}>
      {item.logoUrl && !failed ? (
        <img src={item.logoUrl} alt="" className={size === "lg" ? "h-7 w-7 object-contain" : "h-6 w-6 object-contain"} onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden className="text-sm font-bold text-muted-foreground">{item.displayName.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

export function IntegrationCard({
  item,
  onSelect,
  onConnect,
}: {
  item: CatalogItem;
  onSelect: (item: CatalogItem) => void;
  onConnect: (item: CatalogItem) => void;
}) {
  const categoryLabel = labelFor(item.category);

  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/20">
      <button onClick={() => onSelect(item)} className="flex flex-1 flex-col text-left" aria-label={`${item.displayName} details`}>
        <div className="mb-3 flex items-start justify-between">
          <IntegrationLogo item={item} />
          {item.connected && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
              <span aria-hidden className="h-2 w-2 rounded-full bg-success" />
              Connected
            </span>
          )}
        </div>
        <h3 className="mb-1 truncate text-sm font-semibold text-foreground">{item.displayName}</h3>
        <p className="mb-3 line-clamp-2 min-h-[2rem] text-xs text-muted-foreground">
          {item.description || "No description yet."}
        </p>
      </button>

      <div className="mt-auto flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant="secondary" className="max-w-[120px] truncate px-2 py-0.5 text-[10px] font-medium">
            {categoryLabel}
          </Badge>
          {item.actionCount > 0 && (
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground" title={`${item.actionCount} actions`}>
              <Zap className="h-3 w-3" />
              {item.actionCount}
            </span>
          )}
        </div>
        <button
          onClick={() => (item.connected ? onSelect(item) : onConnect(item))}
          aria-label={`${item.connected ? "Manage" : "Connect"} ${item.displayName}`}
          className={cn(
            "shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
            item.connected
              ? "border border-input text-foreground hover:bg-accent"
              : "bg-primary text-primary-foreground hover:bg-primary/90",
          )}
        >
          {item.connected ? "Manage" : "Connect"}
        </button>
      </div>
    </div>
  );
}
