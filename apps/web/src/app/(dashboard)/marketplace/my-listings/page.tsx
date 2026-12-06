"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, ArrowLeft, Plus, Star, Download, Trash2, AlertCircle, Library } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useMyListings, type MarketplaceListing } from "@/modules/marketplace/use-marketplace";

const STATUS: Record<MarketplaceListing["status"], { label: string; className: string }> = {
  draft: { label: "Draft", className: "border-border text-muted-foreground" },
  pending: { label: "In review", className: "border-warning/40 bg-warning/10 text-warning" },
  published: { label: "Published", className: "border-success/40 bg-success/10 text-success" },
  unlisted: { label: "Unlisted", className: "border-border text-muted-foreground" },
  rejected: { label: "Rejected", className: "border-danger/40 bg-danger/10 text-danger" },
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function MyListingsPage() {
  const { listings, loading, error, publishListing, deleteListing, refresh } = useMyListings();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ id: string; message: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MarketplaceListing | null>(null);

  async function run(id: string, fn: () => Promise<unknown>, fallback: string) {
    setBusyId(id);
    setActionError(null);
    try {
      await fn();
      return true;
    } catch (err) {
      setActionError({ id, message: err instanceof Error ? err.message : fallback });
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    if (await run(confirmDelete.id, () => deleteListing(confirmDelete.id), "Couldn't delete this listing. Try again.")) setConfirmDelete(null);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/marketplace" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft aria-hidden className="h-3.5 w-3.5" /> Marketplace
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">My listings</h1>
          <p className="mt-2 text-sm text-muted-foreground">Environments you&apos;ve shared on the Marketplace.</p>
        </div>
        <Button size="sm" asChild>
          <Link href="/marketplace/new">
            <Plus className="mr-1.5 h-3.5 w-3.5" /> New listing
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div role="alert" className="flex flex-col items-center gap-3 py-16 text-center">
          <AlertCircle aria-hidden className="h-8 w-8 text-danger" />
          <p className="text-sm text-foreground">Couldn&apos;t load your listings.</p>
          <Button variant="outline" size="sm" onClick={() => void refresh()}>Try again</Button>
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <Library aria-hidden className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <h2 className="font-medium text-foreground">No listings yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Package one of your environments so other people can install it in their workspaces.
          </p>
          <Button size="sm" className="mt-5" asChild>
            <Link href="/marketplace/new">
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Create your first listing
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {listings.map((listing) => {
            const status = STATUS[listing.status];
            const busy = busyId === listing.id;
            return (
              <li key={listing.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-semibold text-foreground">{listing.title}</h3>
                      <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium", status.className)}>
                        {status.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">Version {listing.version}</span>
                    </div>
                    {listing.short_desc && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{listing.short_desc}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Download aria-hidden className="h-3 w-3" /> {plural(listing.install_count, "install")}
                      </span>
                      {listing.review_count > 0 && (
                        <span className="flex items-center gap-1">
                          <Star aria-hidden className="h-3 w-3 fill-warning text-warning" />
                          {listing.avg_rating.toFixed(1)} ({listing.review_count})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {listing.status === "published" && (
                      <Button variant="outline" size="sm" className="h-8" asChild>
                        <Link href={`/marketplace/${listing.slug}`}>View</Link>
                      </Button>
                    )}
                    {listing.status === "draft" && (
                      <Button
                        size="sm"
                        className="h-8"
                        disabled={busy}
                        onClick={() => void run(listing.id, () => publishListing(listing.id), "Couldn't publish this listing. Try again.")}
                      >
                        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Publish"}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-danger"
                      disabled={busy}
                      onClick={() => { setActionError(null); setConfirmDelete(listing); }}
                      aria-label={`Delete ${listing.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {actionError?.id === listing.id && !confirmDelete && (
                  <p role="alert" className="mt-3 flex items-start gap-2 text-xs text-danger">
                    <AlertCircle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {actionError.message}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={!!confirmDelete} onOpenChange={(o) => { if (!o && !busyId) setConfirmDelete(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {confirmDelete?.title}?</DialogTitle>
            <DialogDescription>
              It comes off the Marketplace straight away. Workspaces that installed it keep their copy.
            </DialogDescription>
          </DialogHeader>
          {actionError && confirmDelete && actionError.id === confirmDelete.id && (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              {actionError.message}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmDelete(null)} disabled={!!busyId}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void handleDelete()} disabled={!!busyId}>
              {busyId ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete listing"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
