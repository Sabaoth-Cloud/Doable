"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { Star, Download, Sparkles, Shield, BookOpen, Plug, ArrowLeft, Loader2, Check, Calendar, Package, BadgeCheck, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiListWorkspaces, type ApiWorkspace } from "@/lib/api";
import { useMarketplaceListing, useMarketplaceInstalls } from "@/modules/marketplace/use-marketplace";
import { FeaturedPill } from "@/modules/marketplace/marketplace-panel";
import { InstallPermissionDialog } from "@/modules/marketplace/install-permission-dialog";
import { ReportListingDialog } from "@/modules/marketplace/report-listing-dialog";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function MarketplaceListingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [workspaces, setWorkspaces] = useState<ApiWorkspace[]>([]);
  const [workspace, setWorkspace] = useState<ApiWorkspace | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(true);
  const [permissionDialogOpen, setPermissionDialogOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const { listing, reviews, loading } = useMarketplaceListing(slug);
  const { isInstalled, install } = useMarketplaceInstalls(workspace?.id ?? "");

  useEffect(() => {
    (async () => {
      try {
        const res = await apiListWorkspaces();
        setWorkspaces(res.data);
        // Default to the sidebar's active workspace so installs land where the user expects.
        const activeId = localStorage.getItem("doable_active_workspace_id");
        const active = activeId ? res.data.find((w) => w.id === activeId) : null;
        setWorkspace(active ?? res.data[0] ?? null);
      } catch {
        setWorkspaces([]);
      } finally {
        setWorkspaceLoading(false);
      }
    })();
  }, []);

  const handleWorkspaceChange = (id: string) => {
    const next = workspaces.find((w) => w.id === id);
    if (next) {
      setWorkspace(next);
      localStorage.setItem("doable_active_workspace_id", next.id);
    }
  };

  if (loading || workspaceLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
        <Package aria-hidden className="h-10 w-10 text-muted-foreground" />
        <p className="font-medium text-foreground">Listing not found</p>
        <p className="text-sm text-muted-foreground">It may have been removed.</p>
        <Button variant="outline" size="sm" className="mt-2" asChild>
          <Link href="/marketplace">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to Marketplace
          </Link>
        </Button>
      </div>
    );
  }

  const installed = isInstalled(listing.id);
  const contents = [
    { n: listing.skill_count, label: "Skills", Icon: Sparkles },
    { n: listing.rule_count, label: "Rules", Icon: Shield },
    { n: listing.knowledge_count, label: "Knowledge files", Icon: BookOpen },
  ].filter((c) => c.n > 0);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          href="/marketplace"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden className="h-3.5 w-3.5" /> Marketplace
        </Link>

        <div className="mb-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            {(listing.featured || listing.category_name) && (
              <div className="mb-2 flex items-center gap-2">
                {listing.featured && <FeaturedPill />}
                {listing.category_name && <span className="text-xs text-muted-foreground">{listing.category_name}</span>}
              </div>
            )}
            <h1 className="mb-2 break-words text-3xl font-semibold tracking-tight text-foreground">{listing.title}</h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <span>
                By <span className="font-medium text-foreground">{listing.publisher_name}</span>
              </span>
              {listing.publisher_verified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-border px-1.5 text-[10px] font-medium text-foreground">
                  <BadgeCheck aria-hidden className="h-3 w-3 text-primary" /> Verified
                </span>
              )}
              <span>Version {listing.version}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:items-end">
            {workspace ? (
              <>
                {installed ? (
                  <span className="inline-flex h-11 items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Check aria-hidden className="h-4 w-4 text-success" /> Installed
                  </span>
                ) : (
                  <Button size="lg" onClick={() => setPermissionDialogOpen(true)} className="w-full sm:w-auto">
                    <Download className="mr-2 h-4 w-4" /> Install
                  </Button>
                )}
                {workspaces.length > 1 ? (
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    Install to
                    <select
                      value={workspace.id}
                      onChange={(e) => handleWorkspaceChange(e.target.value)}
                      className="max-w-[12rem] rounded-md border border-input bg-background px-2 py-1 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {workspaces.map((w) => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Installs to <span className="font-medium text-foreground">{workspace.name}</span>
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-muted-foreground">You need a workspace to install this.</p>
            )}
          </div>
        </div>

        <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-border py-3 text-sm text-muted-foreground">
          {listing.avg_rating > 0 && (
            <span className="flex items-center gap-1.5">
              <Star aria-hidden className="h-4 w-4 fill-warning text-warning" />
              <span className="font-medium text-foreground">{listing.avg_rating.toFixed(1)}</span>
              ({plural(listing.review_count, "review")})
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Download aria-hidden className="h-4 w-4" />
            {plural(listing.install_count, "install")}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar aria-hidden className="h-4 w-4" />
            Updated {new Date(listing.updated_at).toLocaleDateString()}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">About</h2>
              <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                {listing.long_desc || listing.short_desc || "No description yet."}
              </p>
            </section>

            {listing.changelog && (
              <section>
                <h2 className="mb-3 text-lg font-semibold text-foreground">What&apos;s new in version {listing.version}</h2>
                <pre className="whitespace-pre-wrap break-words rounded-lg bg-muted p-4 font-mono text-xs text-muted-foreground">{listing.changelog}</pre>
              </section>
            )}

            <section>
              <h2 className="mb-3 text-lg font-semibold text-foreground">Reviews{reviews.length > 0 ? ` (${reviews.length})` : ""}</h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-muted-foreground">No reviews yet.</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => (
                    <div key={review.id} className="rounded-lg border border-border bg-card p-4">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-foreground">{review.user_name}</span>
                          <span className="flex items-center gap-0.5 text-warning" aria-label={`${review.rating} out of 5`}>
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} aria-hidden className={`h-3.5 w-3.5 ${i < review.rating ? "fill-warning" : ""}`} />
                            ))}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">{new Date(review.created_at).toLocaleDateString()}</span>
                      </div>
                      {review.title && <p className="mb-1 text-sm font-medium text-foreground">{review.title}</p>}
                      {review.body && <p className="text-sm text-muted-foreground">{review.body}</p>}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">What&apos;s included</h3>
              {contents.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing to install yet.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {contents.map(({ n, label, Icon }) => (
                    <li key={label} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Icon aria-hidden className="h-4 w-4" /> {label}
                      </span>
                      <span className="font-medium text-foreground">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
              {listing.connector_count > 0 && (
                <p className="mt-3 flex items-start gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                  <Plug aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  The publisher uses {plural(listing.connector_count, "MCP connector")}. Connectors aren&apos;t copied on install.
                </p>
              )}
            </div>

            {listing.tags.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-3 text-sm font-semibold text-foreground">Tags</h3>
                <div className="flex flex-wrap gap-1.5">
                  {listing.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/marketplace?search=${encodeURIComponent(tag)}`}
                      className="rounded bg-secondary px-2 py-0.5 text-xs text-secondary-foreground transition-colors hover:bg-accent"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <Link
              href="/help/discover-vs-marketplace"
              className="block rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground transition-colors hover:bg-card"
            >
              <p className="mb-1 font-medium text-foreground">What is the Marketplace?</p>
              <p>How it differs from Discover, where people share whole apps.</p>
            </Link>

            <button
              onClick={() => setReportOpen(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
            >
              <Flag aria-hidden className="h-3.5 w-3.5" /> Report this listing
            </button>
          </aside>
        </div>
      </div>

      {workspace && (
        <InstallPermissionDialog
          open={permissionDialogOpen}
          onOpenChange={setPermissionDialogOpen}
          listing={listing}
          onConfirm={async () => { await install(listing.id); }}
        />
      )}

      <ReportListingDialog open={reportOpen} onOpenChange={setReportOpen} listingId={listing.id} listingTitle={listing.title} />
    </div>
  );
}
