"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowLeft, ArrowRight, Check, Box, Sparkles, Shield, BookOpen, Plug, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiListWorkspaces, apiFetch, type ApiWorkspace } from "@/lib/api";
import { useEnvironments, type Environment } from "@/modules/environments/use-environments";
import { ScopeBadge } from "@/modules/environments/env-shared";
import { useMyListings, type MarketplaceCategory, type MarketplaceListing } from "@/modules/marketplace/use-marketplace";

type Step = "environment" | "metadata" | "preview" | "publish";
type Submit = "idle" | "creating" | "publishing" | "error";

const STEPS: { id: Step; label: string }[] = [
  { id: "environment", label: "Environment" },
  { id: "metadata", label: "Details" },
  { id: "preview", label: "Preview" },
  { id: "publish", label: "Publish" },
];

const FIELD = "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export default function MarketplaceNewPage() {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<ApiWorkspace | null>(null);
  const [wsLoading, setWsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiListWorkspaces();
        // Honor the sidebar's active workspace so the picker shows its environments.
        const activeId = localStorage.getItem("doable_active_workspace_id");
        const active = activeId ? res.data.find((w) => w.id === activeId) : null;
        setWorkspace(active ?? res.data[0] ?? null);
      } catch {
        setWorkspace(null);
      } finally {
        setWsLoading(false);
      }
    })();
  }, []);

  if (wsLoading) {
    return (
      <div className="flex h-full items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
        <p className="text-sm text-muted-foreground">You need a workspace before you can list an environment.</p>
        <Button variant="outline" size="sm" className="mt-3" asChild>
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
      </div>
    );
  }

  return <Wizard workspace={workspace} onCancel={() => router.push("/marketplace")} />;
}

function Wizard({ workspace, onCancel }: { workspace: ApiWorkspace; onCancel: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("environment");

  // listForWorkspace leaves out project-scoped environments (the ones most people customise),
  // so both scopes are fetched and merged here.
  const { environments: workspaceEnvs, loading: workspaceEnvsLoading } = useEnvironments(workspace.id);
  const [projectEnvs, setProjectEnvs] = useState<Environment[]>([]);
  const [projectEnvsLoading, setProjectEnvsLoading] = useState(true);
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  useEffect(() => {
    setProjectEnvsLoading(true);
    apiFetch<{ data: Environment[] }>(`/workspaces/${workspace.id}/environments?scope=project`)
      .then((res) => setProjectEnvs(res.data))
      .catch(() => setProjectEnvs([]))
      .finally(() => setProjectEnvsLoading(false));
  }, [workspace.id]);
  useEffect(() => {
    apiFetch<{ data: MarketplaceCategory[] }>("/marketplace/categories")
      .then((res) => setCategories(res.data))
      .catch(() => setCategories([]));
  }, []);
  const environments = useMemo(() => [...workspaceEnvs, ...projectEnvs], [workspaceEnvs, projectEnvs]);
  const envsLoading = workspaceEnvsLoading || projectEnvsLoading;
  const { createListing, publishListing } = useMyListings();

  const [envId, setEnvId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [longDesc, setLongDesc] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [category, setCategory] = useState("");
  const [submitting, setSubmitting] = useState<Submit>("idle");
  const [error, setError] = useState<string | null>(null);
  const [createdListingId, setCreatedListingId] = useState<string | null>(null);
  const [finalStatus, setFinalStatus] = useState<MarketplaceListing["status"] | null>(null);

  const env = useMemo(() => environments.find((e) => e.id === envId) ?? null, [environments, envId]);

  useEffect(() => {
    if (!env) return;
    setTitle((cur) => cur || env.name);
    setSlug((cur) => cur || slugify(env.name));
    setShortDesc((cur) => cur || env.description.slice(0, 200));
  }, [env]);

  const tags = useMemo(
    () =>
      tagsInput
        .split(/[,\n]/)
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10),
    [tagsInput],
  );

  const stepIdx = STEPS.findIndex((s) => s.id === step);
  const canAdvance = step === "environment" ? !!envId : step === "metadata" ? title.trim().length > 0 && /^[a-z0-9-]+$/.test(slug) : true;
  const busy = submitting === "creating" || submitting === "publishing";

  async function handleSubmit() {
    if (!envId) return;
    setError(null);
    try {
      // A retry after a failed publish reuses the draft instead of creating a second one (the slug is taken).
      let id = createdListingId;
      if (!id) {
        setSubmitting("creating");
        const created = await createListing({
          environmentId: envId,
          title: title.trim(),
          slug,
          shortDesc: shortDesc.trim() || undefined,
          longDesc: longDesc.trim() || undefined,
          tags: tags.length > 0 ? tags : undefined,
          categoryId: category || undefined,
        });
        id = created.id;
        setCreatedListingId(id);
      }
      setSubmitting("publishing");
      setFinalStatus(await publishListing(id));
      setSubmitting("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't publish this listing. Try again.");
      setSubmitting("error");
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link href="/marketplace" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft aria-hidden className="h-3.5 w-3.5" /> Marketplace
      </Link>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight text-foreground">New listing</h1>

      <Stepper active={stepIdx} />

      <div className="mt-6 rounded-xl border border-border bg-card p-4 sm:p-6">
        {step === "environment" && <PickEnvironmentStep environments={environments} envId={envId} onPick={setEnvId} loading={envsLoading} />}

        {step === "metadata" && (
          <MetadataStep
            {...{ title, setTitle, slug, setSlug, shortDesc, setShortDesc, longDesc, setLongDesc, tagsInput, setTagsInput, category, setCategory, categories }}
          />
        )}

        {step === "preview" && env && <PreviewStep env={env} title={title} shortDesc={shortDesc} tags={tags} />}

        {step === "publish" && (
          <PublishStep
            submitting={submitting}
            finalStatus={finalStatus}
            error={error}
            draftSaved={!!createdListingId}
            onPublish={handleSubmit}
            onViewListing={() => router.push(`/marketplace/${slug}`)}
            onManage={() => router.push("/marketplace/my-listings")}
          />
        )}
      </div>

      {!finalStatus && (
        <div className="mt-6 flex items-center justify-between">
          <Button variant="outline" onClick={() => (stepIdx === 0 ? onCancel() : setStep(STEPS[stepIdx - 1]!.id))} disabled={busy}>
            <ArrowLeft className="mr-1 h-4 w-4" />
            {stepIdx === 0 ? "Cancel" : "Back"}
          </Button>
          {step !== "publish" && (
            <Button onClick={() => setStep(STEPS[stepIdx + 1]!.id)} disabled={!canAdvance}>
              Continue <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function Stepper({ active }: { active: number }) {
  return (
    <>
      <p className="text-sm text-muted-foreground sm:hidden">
        Step {active + 1} of {STEPS.length}: <span className="font-medium text-foreground">{STEPS[active]!.label}</span>
      </p>
      <ol className="hidden items-center gap-3 text-xs sm:flex">
        {STEPS.map((s, idx) => {
          const done = idx < active;
          const current = idx === active;
          return (
            <li key={s.id} aria-current={current ? "step" : undefined} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-medium",
                  done || current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check aria-hidden className="h-3 w-3" /> : idx + 1}
              </span>
              <span className={current ? "font-medium text-foreground" : "text-muted-foreground"}>{s.label}</span>
              {idx < STEPS.length - 1 && <span aria-hidden className="h-px w-6 bg-border" />}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function PickEnvironmentStep({ environments, envId, onPick, loading }: { environments: Environment[]; envId: string | null; onPick: (id: string) => void; loading: boolean }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (environments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <Box aria-hidden className="mb-2 h-8 w-8 text-muted-foreground" />
        <p className="font-medium text-foreground">No environments yet</p>
        <p className="mt-1 text-sm text-muted-foreground">An environment groups skills, rules and knowledge files. Create one first.</p>
        <Button variant="outline" size="sm" className="mt-4" asChild>
          <Link href="/workspace-settings?tab=environments">Open environments</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-1 text-base font-semibold text-foreground">Choose an environment</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Its skills, rules and knowledge files are copied into the listing. MCP connectors and their credentials are never included.
      </p>
      <div role="radiogroup" aria-label="Environment" className="grid gap-2">
        {environments.map((env) => {
          const selected = envId === env.id;
          return (
            <button
              key={env.id}
              role="radio"
              aria-checked={selected}
              onClick={() => onPick(env.id)}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                selected ? "border-foreground/40 bg-secondary" : "border-border hover:bg-accent",
              )}
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                <Box aria-hidden className="h-4 w-4 text-muted-foreground" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-medium text-foreground">{env.name}</span>
                  <ScopeBadge scope={env.scope} />
                </span>
                {env.description && <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{env.description}</span>}
              </span>
              {selected && <Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-foreground" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MetadataStep(props: {
  title: string;
  setTitle: (v: string) => void;
  slug: string;
  setSlug: (v: string) => void;
  shortDesc: string;
  setShortDesc: (v: string) => void;
  longDesc: string;
  setLongDesc: (v: string) => void;
  tagsInput: string;
  setTagsInput: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  categories: MarketplaceCategory[];
}) {
  const slugValid = /^[a-z0-9-]+$/.test(props.slug);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="mb-1 text-base font-semibold text-foreground">Listing details</h2>
        <p className="text-sm text-muted-foreground">What people see in the Marketplace.</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={props.title}
          onChange={(e) => {
            props.setTitle(e.target.value);
            // Keep the slug in step until it's edited by hand.
            if (props.slug === slugify(props.title)) props.setSlug(slugify(e.target.value));
          }}
          maxLength={100}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="slug">Address</Label>
        <Input id="slug" value={props.slug} onChange={(e) => props.setSlug(slugify(e.target.value))} maxLength={100} aria-describedby="slug-help" />
        <p id="slug-help" className="break-all text-xs text-muted-foreground">
          /marketplace/{props.slug || "your-listing"}
          {!slugValid && props.slug.length > 0 && <span className="ml-2 text-danger">Use lowercase letters, numbers and dashes.</span>}
        </p>
      </div>

      {props.categories.length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <select id="category" value={props.category} onChange={(e) => props.setCategory(e.target.value)} className={FIELD}>
            <option value="">None</option>
            {props.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="short">Short description</Label>
        <Input id="short" value={props.shortDesc} onChange={(e) => props.setShortDesc(e.target.value)} maxLength={200} placeholder="One sentence for the listing card" />
        <p className="text-xs text-muted-foreground">{props.shortDesc.length}/200</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="long">Full description</Label>
        <Textarea
          id="long"
          value={props.longDesc}
          onChange={(e) => props.setLongDesc(e.target.value)}
          rows={6}
          maxLength={5000}
          placeholder="What does this environment do, and who is it for?"
        />
        <p className="text-xs text-muted-foreground">{props.longDesc.length}/5000</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="tags">Tags</Label>
        <Input id="tags" value={props.tagsInput} onChange={(e) => props.setTagsInput(e.target.value)} placeholder="react, design, testing" aria-describedby="tags-help" />
        <p id="tags-help" className="text-xs text-muted-foreground">Separate tags with commas. Up to 10.</p>
      </div>
    </div>
  );
}

function PreviewStep({ env, title, shortDesc, tags }: { env: Environment; title: string; shortDesc: string; tags: string[] }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="mb-1 text-base font-semibold text-foreground">Preview</h2>
        <p className="text-sm text-muted-foreground">Roughly how your listing appears in the Marketplace.</p>
      </div>

      <div className="rounded-xl border border-border bg-background p-4">
        <h3 className="break-words font-semibold text-foreground">{title || env.name}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{shortDesc || env.description || "No description yet."}</p>
        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {tags.map((t) => (
              <span key={t} className="rounded bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">{t}</span>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-border p-4">
        <p className="text-sm font-medium text-foreground">What people get when they install it</p>
        <p className="mt-1 text-xs text-muted-foreground">Before installing, people see the exact counts.</p>
        <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-2"><Sparkles aria-hidden className="h-3 w-3" /> Your skills, added to their Doth AI</li>
          <li className="flex items-center gap-2"><Shield aria-hidden className="h-3 w-3" /> Your rules, applied to matching files</li>
          <li className="flex items-center gap-2"><BookOpen aria-hidden className="h-3 w-3" /> Your knowledge files, as context</li>
          <li className="flex items-center gap-2"><Plug aria-hidden className="h-3 w-3" /> Not your MCP connectors. They aren&apos;t copied.</li>
        </ul>
      </div>
    </div>
  );
}

function PublishStep({
  submitting,
  finalStatus,
  error,
  draftSaved,
  onPublish,
  onViewListing,
  onManage,
}: {
  submitting: Submit;
  finalStatus: MarketplaceListing["status"] | null;
  error: string | null;
  draftSaved: boolean;
  onPublish: () => void;
  onViewListing: () => void;
  onManage: () => void;
}) {
  if (finalStatus) {
    const live = finalStatus === "published";
    return (
      <div role="status" className="py-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
          <Check aria-hidden className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">{live ? "Your listing is live" : "Submitted for review"}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {live ? "Anyone can find it in the Marketplace and install it." : "A moderator checks it before it appears in the Marketplace."}
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Button variant="outline" onClick={onManage}>My listings</Button>
          {live && (
            <Button onClick={onViewListing}>
              View listing <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-foreground">Ready to publish?</h2>
      <p className="text-sm text-muted-foreground">You can delete the listing later from My listings.</p>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
          <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {error}
            {draftSaved && " Your draft is saved, so you can try again here or publish it from My listings."}
          </span>
        </p>
      )}

      <Button onClick={onPublish} disabled={submitting === "creating" || submitting === "publishing"} className="w-full">
        {submitting === "creating" ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating listing</>
        ) : submitting === "publishing" ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Publishing</>
        ) : (
          "Publish listing"
        )}
      </Button>
    </div>
  );
}
