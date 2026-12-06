"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Store, Search, Star, Download, Sparkles, BookOpen, Shield, HelpCircle, Plus, Library, Upload, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useMarketplaceBrowse, useMarketplaceInstalls, type MarketplaceListing } from "./use-marketplace";
import { InstallPermissionDialog } from "./install-permission-dialog";
import { ImportBundleDialog } from "./import-bundle-dialog";

type Sort = "popular" | "newest" | "rating";
const SORTS: { id: Sort; label: string }[] = [
  { id: "popular", label: "Popular" },
  { id: "newest", label: "Newest" },
  { id: "rating", label: "Top rated" },
];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function Composition({ listing }: { listing: MarketplaceListing }) {
  const parts = [
    { n: listing.skill_count, word: "skill", Icon: Sparkles },
    { n: listing.rule_count, word: "rule", Icon: Shield },
    { n: listing.knowledge_count, word: "file", Icon: BookOpen },
  ].filter((p) => p.n > 0);
  if (parts.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {parts.map(({ n, word, Icon }) => (
        <span key={word} className="flex items-center gap-1">
          <Icon aria-hidden className="h-3 w-3" />
          {plural(n, word)}
        </span>
      ))}
    </div>
  );
}

export function FeaturedPill() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-doth-chartreuse px-2 py-0.5 text-[11px] font-semibold text-doth-chartreuse-ink">
      <Star aria-hidden className="h-3 w-3" /> Featured
    </span>
  );
}

function ListingCard({ listing, installed, onInstall }: { listing: MarketplaceListing; installed: boolean; onInstall: () => void }) {
  return (
    <div className="relative flex flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-foreground/20">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-foreground">
            <Link
              href={`/marketplace/${listing.slug}`}
              className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {listing.title}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">By {listing.publisher_name}</p>
        </div>
        {listing.featured && <FeaturedPill />}
      </div>

      <p className="mb-4 line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">{listing.short_desc || "No description yet."}</p>

      <div className="mb-4 space-y-2">
        <Composition listing={listing} />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {listing.avg_rating > 0 && (
            <span className="flex items-center gap-1">
              <Star aria-hidden className="h-3 w-3 fill-warning text-warning" />
              {listing.avg_rating.toFixed(1)} ({listing.review_count})
            </span>
          )}
          <span className="flex items-center gap-1">
            <Download aria-hidden className="h-3 w-3" />
            {plural(listing.install_count, "install")}
          </span>
          {listing.category_name && <span>{listing.category_name}</span>}
        </div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Version {listing.version}</span>
        {installed ? (
          <span className="relative z-10 text-xs font-medium text-muted-foreground">Installed</span>
        ) : (
          <Button size="sm" onClick={onInstall} className="relative z-10 h-8" aria-label={`Install ${listing.title}`}>
            Install
          </Button>
        )}
      </div>
    </div>
  );
}

export function MarketplacePanel({ workspaceId, initialSearch = "" }: { workspaceId: string; initialSearch?: string }) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [activeCategory, setActiveCategory] = useState<string | undefined>();
  const [sortBy, setSortBy] = useState<Sort>("popular");
  const [pendingListing, setPendingListing] = useState<MarketplaceListing | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const { listings, categories, total, loading, error, refresh } = useMarketplaceBrowse({
    category: activeCategory,
    search: search || undefined,
    sort: sortBy,
  });
  const { isInstalled, install } = useMarketplaceInstalls(workspaceId);

  const tabs = [{ slug: "", name: "All" }, ...categories];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="text-3xl font-semibold tracking-tight text-foreground">Marketplace</h1>
              <Link
                href="/help/discover-vs-marketplace"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <HelpCircle aria-hidden className="h-3 w-3" />
                Discover vs Marketplace
              </Link>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              AI environments people have shared: skills, rules and knowledge files you can install in your workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="mr-1.5 h-3.5 w-3.5" /> Import
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/marketplace/my-listings">
                <Library className="mr-1.5 h-3.5 w-3.5" /> My listings
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/marketplace/new">
                <Plus className="mr-1.5 h-3.5 w-3.5" /> New listing
              </Link>
            </Button>
          </div>
        </div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label="Search the Marketplace"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search environments and tags"
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <div role="group" aria-label="Sort" className="flex w-fit items-center gap-0.5 rounded-lg border border-border bg-card p-0.5">
            {SORTS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSortBy(s.id)}
                aria-pressed={sortBy === s.id}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  sortBy === s.id ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div role="group" aria-label="Category" className="mb-6 flex items-center gap-1 overflow-x-auto border-b border-border pb-px">
          {tabs.map((cat) => {
            const active = (activeCategory ?? "") === cat.slug;
            return (
              <button
                key={cat.slug || "all"}
                onClick={() => setActiveCategory(cat.slug || undefined)}
                aria-pressed={active}
                className={cn(
                  "-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                  active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="animate-pulse rounded-xl border border-border bg-card p-5">
                <div className="mb-3 h-5 w-3/4 rounded bg-muted" />
                <div className="mb-4 h-3 w-1/3 rounded bg-muted" />
                <div className="mb-2 h-4 w-full rounded bg-muted" />
                <div className="mb-4 h-4 w-2/3 rounded bg-muted" />
                <div className="ml-auto h-8 w-20 rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-16 text-center">
            <AlertCircle aria-hidden className="h-8 w-8 text-danger" />
            <p className="text-sm text-foreground">Couldn&apos;t load the Marketplace.</p>
            <Button variant="outline" size="sm" onClick={() => void refresh()}>Try again</Button>
          </div>
        ) : listings.length === 0 ? (
          <div className="py-16 text-center">
            <Store aria-hidden className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
            <p className="font-medium text-foreground">{search ? "No environments match that search" : "Nothing listed here yet"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {search ? "Try a different word or tag." : "Package one of your environments to be the first."}
            </p>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-muted-foreground">{plural(total, "environment")}</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  installed={isInstalled(listing.id)}
                  onInstall={() => setPendingListing(listing)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {pendingListing && (
        <InstallPermissionDialog
          open
          onOpenChange={(o) => { if (!o) setPendingListing(null); }}
          listing={pendingListing}
          onConfirm={async () => {
            await install(pendingListing.id);
            router.push("/workspace-settings?tab=environments");
          }}
        />
      )}

      <ImportBundleDialog open={importOpen} onOpenChange={setImportOpen} workspaceId={workspaceId} />
    </div>
  );
}
