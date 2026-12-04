"use client";

import { useState, useEffect } from "react";
import {
  Globe,
  ExternalLink,
  Trash2,
  Loader2,
  Check,
  Copy,
  Plus,
  AlertCircle,
  ShieldCheck,
  Clock,
  RefreshCw,
} from "lucide-react";
import {
  apiListCustomDomains,
  apiAddCustomDomain,
  apiRemoveCustomDomain,
  apiVerifyCustomDomain,
  type ApiProject,
  type ApiCustomDomain,
} from "@/lib/api";
import { SectionCard, publishedUrl } from "./project-settings-shared";

// ═══════════════════════════════════════════════════════════════
// CUSTOM DOMAIN TAB
// ═══════════════════════════════════════════════════════════════

export function DomainTab({
  project,
  addToast,
}: {
  project: ApiProject;
  addToast: (type: "success" | "error", msg: string) => void;
}) {
  const [customDomains, setCustomDomains] = useState<ApiCustomDomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDomain, setNewDomain] = useState("");
  const [adding, setAdding] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const liveUrl = publishedUrl(project);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await apiListCustomDomains(project.id);
        if (!cancelled) setCustomDomains(res.data);
      } catch (err) {
        if (!cancelled) addToast("error", err instanceof Error ? err.message : "Couldn't load your domains.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [project.id, addToast]);

  useEffect(() => {
    const hasPending = customDomains.some(
      (d) => d.status === "pending" || d.status === "verifying" || d.status === "ssl_pending"
    );
    if (!hasPending) return;

    const interval = setInterval(async () => {
      try {
        const res = await apiListCustomDomains(project.id);
        setCustomDomains(res.data);
      } catch {
        // ignore
      }
    }, 15_000);

    return () => clearInterval(interval);
  }, [project.id, customDomains]);

  const handleAddDomain = async () => {
    const domain = newDomain.trim().toLowerCase();
    if (!domain) return;

    setAdding(true);
    try {
      const res = await apiAddCustomDomain(project.id, domain);
      setCustomDomains((prev) => [res.data, ...prev]);
      setNewDomain("");
      addToast("success", `Added ${domain}. Add the DNS record below to finish.`);
    } catch (err: any) {
      addToast("error", err?.body?.error ?? "Couldn't add that domain.");
    } finally {
      setAdding(false);
    }
  };

  const handleVerify = async (domainId: string) => {
    setVerifyingId(domainId);
    try {
      const res = await apiVerifyCustomDomain(domainId);
      setCustomDomains((prev) =>
        prev.map((d) => (d.id === domainId ? res.data : d))
      );
      if (res.data.status === "active") {
        addToast("success", `${res.data.domain} is live.`);
      } else if (res.data.status === "failed") {
        addToast("error", res.data.verification_errors ?? "We couldn't verify that domain yet.");
      }
    } catch (err: any) {
      addToast("error", err?.body?.error ?? "Couldn't check the domain. Try again.");
    } finally {
      setVerifyingId(null);
    }
  };

  const handleRemove = async (domainId: string, domain: string) => {
    if (!window.confirm(`Remove ${domain}? The app stops loading there.`)) return;
    setRemovingId(domainId);
    try {
      await apiRemoveCustomDomain(domainId);
      setCustomDomains((prev) => prev.filter((d) => d.id !== domainId));
      addToast("success", "Domain removed.");
    } catch (err: any) {
      addToast("error", err?.body?.error ?? "Couldn't remove the domain.");
    } finally {
      setRemovingId(null);
    }
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      addToast("error", "Couldn't copy. Select the text and copy it instead.");
    }
  };

  type StatusInfo = { label: string; color: string; icon: React.ReactNode };
  const defaultStatus: StatusInfo = {
    label: "Waiting for DNS",
    color: "bg-warning/10 text-warning",
    icon: <Clock className="h-3 w-3" />,
  };
  const statusConfig: Record<string, StatusInfo> = {
    pending: defaultStatus,
    verifying: {
      label: "Verifying",
      color: "bg-primary/10 text-primary",
      icon: <Loader2 className="h-3 w-3 animate-spin" />,
    },
    ssl_pending: {
      label: "Setting up HTTPS",
      color: "bg-primary/10 text-primary",
      icon: <Loader2 className="h-3 w-3 animate-spin" />,
    },
    active: {
      label: "Active",
      color: "bg-success/10 text-success",
      icon: <ShieldCheck className="h-3 w-3" />,
    },
    failed: {
      label: "Failed",
      color: "bg-danger/10 text-danger",
      icon: <AlertCircle className="h-3 w-3" />,
    },
    removing: {
      label: "Removing",
      color: "bg-muted text-muted-foreground",
      icon: <Loader2 className="h-3 w-3 animate-spin" />,
    },
  };

  return (
    <div className="space-y-6">
      {/* Default Domain */}
      <SectionCard title="Doth address" description="Every published app gets one. It keeps working after you add your own domain.">
        {liveUrl ? (
          <div className="flex flex-col gap-3 rounded-lg bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 break-all font-mono text-sm text-foreground">
              {liveUrl.replace(/^https?:\/\//i, "")}
            </p>
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Visit
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ) : (
          <p className="rounded-lg bg-muted/30 p-4 text-sm text-muted-foreground">
            Not published yet. Publish from the editor to get your address.
          </p>
        )}
      </SectionCard>

      {/* Custom Domain */}
      <SectionCard title="Your own domain" description="Serve the published app from a domain you own.">
          <div className="space-y-5">
            {/* Add domain form */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                aria-label="Domain"
                autoCapitalize="none"
                spellCheck={false}
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !adding && handleAddDomain()}
                placeholder="app.example.com"
                className="flex h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button
                onClick={handleAddDomain}
                disabled={!newDomain.trim() || adding}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              >
                {adding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Add domain
              </button>
            </div>

            {loading && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            )}

            {!loading && customDomains.length === 0 && (
              <div className="rounded-lg border-2 border-dashed border-border p-6 text-center">
                <Globe className="mx-auto h-8 w-8 text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No domains yet. Add one above.
                </p>
              </div>
            )}

            {!loading &&
              customDomains.map((d) => {
                const status = statusConfig[d.status] ?? defaultStatus;
                const isVerifying = verifyingId === d.id;
                const isRemoving = removingId === d.id;

                return (
                  <div key={d.id} className="space-y-4 rounded-lg border border-border p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                        <p className="break-all font-mono text-sm font-medium text-foreground">{d.domain}</p>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${status.color}`}>
                          {status.icon}
                          {status.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {d.status === "active" && (
                          <a
                            href={`https://${d.domain}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          >
                            Visit
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {d.status !== "active" && d.status !== "removing" && (
                          <button
                            onClick={() => handleVerify(d.id)}
                            disabled={isVerifying}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
                          >
                            {isVerifying ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3 w-3" />
                            )}
                            Verify
                          </button>
                        )}
                        <button
                          onClick={() => handleRemove(d.id, d.domain)}
                          disabled={isRemoving}
                          aria-label={`Remove ${d.domain}`}
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-transparent px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                        >
                          {isRemoving ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    {d.status !== "active" && d.status !== "removing" && (
                      <div className="rounded-lg bg-muted/30 p-4 space-y-3">
                        <div>
                          <h4 className="text-sm font-medium text-foreground">Add this DNS record</h4>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            In your Cloudflare DNS settings, add this CNAME record with the proxy turned on.
                          </p>
                        </div>
                        <dl className="divide-y divide-border rounded-md border border-border bg-background text-xs">
                          <div className="grid gap-1 px-3 py-2 sm:grid-cols-[4.5rem_1fr]">
                            <dt className="text-muted-foreground">Type</dt>
                            <dd className="font-mono text-foreground">CNAME</dd>
                          </div>
                          <div className="grid gap-1 px-3 py-2 sm:grid-cols-[4.5rem_1fr]">
                            <dt className="text-muted-foreground">Name</dt>
                            <dd className="break-all font-mono text-foreground">{d.domain}</dd>
                          </div>
                          <div className="grid gap-1 px-3 py-2 sm:grid-cols-[4.5rem_1fr]">
                            <dt className="text-muted-foreground">Target</dt>
                            <dd className="flex items-start justify-between gap-2">
                              <span className="min-w-0 break-all font-mono text-foreground">{d.cname_target}</span>
                              <button
                                onClick={() => void copyToClipboard(d.cname_target, `cname-${d.id}`)}
                                className="-my-1 shrink-0 rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                                aria-label="Copy target"
                                title="Copy target"
                              >
                                {copiedField === `cname-${d.id}` ? (
                                  <Check className="h-3 w-3 text-success" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </dd>
                          </div>
                        </dl>
                        <p className="text-xs text-muted-foreground">
                          The domain must use Cloudflare DNS, and the record must be proxied. Once it is added, select Verify. We also check again every 15 seconds while this page is open.
                        </p>
                      </div>
                    )}

                    {d.verification_errors && d.status === "failed" && (
                      <div className="flex items-start gap-2 rounded-lg bg-danger/10 p-3">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                        <p className="text-xs text-danger">{d.verification_errors}</p>
                      </div>
                    )}

                    {d.status === "active" && (
                      <div className="flex items-start gap-2 rounded-lg bg-success/10 p-3">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        <p className="text-xs text-success">
                          Live. Cloudflare handles the HTTPS certificate for this domain.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
      </SectionCard>
    </div>
  );
}
