import { Check } from "lucide-react";

// --- Category-specific preview mockups ---

function DashboardPreview() {
  return (
    <div className="flex h-full w-full overflow-hidden rounded-t-xl bg-secondary">
      {/* Sidebar */}
      <div className="flex w-12 shrink-0 flex-col gap-2.5 border-r border-border bg-foreground/5 p-2 pt-3">
        <div className="h-5 w-5 rounded bg-primary/60 mx-auto" />
        <div className="mt-2 space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`mx-auto h-3.5 w-3.5 rounded ${i === 1 ? "bg-primary/50" : "bg-foreground/10"}`}
            />
          ))}
        </div>
      </div>
      {/* Main content */}
      <div className="flex flex-1 flex-col p-3">
        {/* Header bar */}
        <div className="mb-3 flex items-center justify-between">
          <div className="h-2.5 w-20 rounded bg-foreground/10" />
          <div className="flex gap-1.5">
            <div className="h-4 w-4 rounded bg-foreground/10" />
            <div className="h-4 w-16 rounded-full bg-primary/40" />
          </div>
        </div>
        {/* Stat cards */}
        <div className="mb-3 grid grid-cols-4 gap-2">
          {[
            { color: "bg-primary/30", border: "border-primary/20" },
            { color: "bg-doth-emerald/30", border: "border-doth-emerald/20" },
            { color: "bg-doth-chartreuse/30", border: "border-doth-chartreuse/20" },
            { color: "bg-doth-mint/30", border: "border-doth-mint/20" },
          ].map((card, i) => (
            <div
              key={i}
              className={`rounded-md border ${card.border} ${card.color} p-1.5`}
            >
              <div className="h-1.5 w-6 rounded bg-foreground/20 mb-1" />
              <div className="h-3 w-8 rounded bg-foreground/30" />
            </div>
          ))}
        </div>
        {/* Chart area */}
        <div className="flex-1 rounded-md border border-border bg-foreground/5 p-2">
          <div className="mb-2 h-1.5 w-12 rounded bg-foreground/10" />
          <div className="flex h-full items-end gap-1 pb-1">
            {[40, 65, 45, 80, 55, 70, 60, 90, 50, 75, 85, 65].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t bg-primary/40"
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function LandingPagePreview() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-t-xl bg-secondary">
      {/* Nav */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <div className="h-4 w-4 rounded bg-primary/60" />
          <div className="h-2 w-12 rounded bg-foreground/20" />
        </div>
        <div className="flex items-center gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-1.5 w-8 rounded bg-foreground/15" />
          ))}
          <div className="h-4 w-14 rounded-full bg-primary/50" />
        </div>
      </div>
      {/* Hero */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="mb-2 h-3 w-24 rounded-full bg-primary/20 border border-primary/30" />
        <div className="mb-1.5 h-3 w-44 rounded bg-foreground/30" />
        <div className="mb-1 h-3 w-36 rounded bg-foreground/25" />
        <div className="mb-3 h-2 w-48 rounded bg-foreground/10" />
        <div className="flex gap-2">
          <div className="h-5 w-18 rounded-full bg-primary/60" />
          <div className="h-5 w-18 rounded-full border border-foreground/20 bg-foreground/5" />
        </div>
      </div>
      {/* Feature grid */}
      <div className="grid grid-cols-3 gap-2 px-4 pb-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-lg border border-foreground/5 bg-foreground/5 p-2"
          >
            <div className="mb-1.5 h-4 w-4 rounded bg-primary/30" />
            <div className="mb-1 h-1.5 w-full rounded bg-foreground/15" />
            <div className="h-1.5 w-3/4 rounded bg-foreground/10" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EcommercePreview() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-t-xl bg-secondary">
      {/* Nav bar */}
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-doth-chartreuse/50" />
          <div className="h-2 w-12 rounded bg-foreground/20" />
        </div>
        <div className="flex items-center gap-3">
          {["Women", "Men", "Sale"].map((_, i) => (
            <div key={i} className="h-1.5 w-8 rounded bg-foreground/15" />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3.5 w-3.5 rounded bg-foreground/10" />
          <div className="h-3.5 w-3.5 rounded bg-foreground/10" />
          <div className="relative h-3.5 w-3.5 rounded bg-foreground/10">
            <div className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-doth-chartreuse/70" />
          </div>
        </div>
      </div>
      {/* Product grid */}
      <div className="grid flex-1 grid-cols-3 gap-2 p-3">
        {[
          "bg-doth-mint/30",
          "bg-primary/30",
          "bg-doth-chartreuse/30",
          "bg-doth-emerald/30",
          "bg-primary/30",
          "bg-doth-mint/30",
        ].map((bg, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className={`aspect-[3/4] rounded-lg ${bg} border border-border`} />
            <div className="h-1.5 w-3/4 rounded bg-foreground/15" />
            <div className="h-1.5 w-1/2 rounded bg-doth-chartreuse/30" />
          </div>
        ))}
      </div>
    </div>
  );
}

function PortfolioPreview() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-t-xl bg-secondary">
      {/* Nav */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <div className="h-2 w-16 rounded bg-foreground/25" />
        <div className="flex gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-1.5 w-8 rounded bg-foreground/15" />
          ))}
        </div>
      </div>
      {/* Hero */}
      <div className="mx-4 mb-3 rounded-xl bg-gradient-to-r from-doth-emerald/25 to-doth-emerald/5 border border-doth-emerald/10 p-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-full bg-doth-emerald/30" />
          <div className="flex-1">
            <div className="mb-1 h-3 w-28 rounded bg-foreground/25" />
            <div className="mb-1 h-2 w-20 rounded bg-doth-emerald/20" />
            <div className="h-1.5 w-40 rounded bg-foreground/10" />
          </div>
        </div>
      </div>
      {/* Work grid */}
      <div className="grid flex-1 grid-cols-3 gap-2 px-4 pb-3">
        {[
          "from-doth-emerald/25 to-doth-emerald/5",
          "from-doth-emerald/25 to-doth-emerald/5",
          "from-doth-emerald/25 to-doth-emerald/5",
          "from-primary/25 to-primary/5",
          "from-doth-emerald/25 to-doth-emerald/5",
          "from-doth-emerald/25 to-doth-emerald/5",
        ].map((gradient, i) => (
          <div
            key={i}
            className={`aspect-square rounded-lg bg-gradient-to-br ${gradient} border border-foreground/5`}
          />
        ))}
      </div>
    </div>
  );
}

function BlogPreview() {
  return (
    <div className="flex h-full w-full overflow-hidden rounded-t-xl bg-secondary">
      {/* Content area */}
      <div className="flex flex-1 flex-col p-4">
        {/* Nav */}
        <div className="mb-3 flex items-center justify-between">
          <div className="h-2.5 w-14 rounded bg-doth-chartreuse/30" />
          <div className="flex gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-1.5 w-8 rounded bg-foreground/12" />
            ))}
          </div>
        </div>
        {/* Featured article */}
        <div className="mb-3 flex gap-3">
          <div className="h-16 w-20 shrink-0 rounded-lg bg-gradient-to-br from-doth-chartreuse/25 to-doth-chartreuse/5 border border-doth-chartreuse/10" />
          <div className="flex flex-1 flex-col justify-center gap-1.5">
            <div className="h-2 w-full rounded bg-foreground/20" />
            <div className="h-2 w-3/4 rounded bg-foreground/15" />
            <div className="h-1.5 w-1/2 rounded bg-foreground/8" />
          </div>
        </div>
        {/* Article list */}
        {[1, 2, 3].map((i) => (
          <div key={i} className="mb-2 flex items-center gap-2 border-t border-border pt-2">
            <div className="h-8 w-10 shrink-0 rounded bg-foreground/10" />
            <div className="flex-1">
              <div className="mb-0.5 h-1.5 w-full rounded bg-foreground/15" />
              <div className="h-1.5 w-2/3 rounded bg-foreground/8" />
            </div>
          </div>
        ))}
      </div>
      {/* Sidebar */}
      <div className="w-20 shrink-0 border-l border-border bg-foreground/5 p-2 pt-10">
        <div className="mb-2 h-1.5 w-full rounded bg-foreground/10" />
        <div className="space-y-1.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-1.5 w-full rounded bg-doth-chartreuse/15" />
          ))}
        </div>
        <div className="mt-4 mb-2 h-1.5 w-full rounded bg-foreground/10" />
        <div className="space-y-1.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-1">
              <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-foreground/10" />
              <div className="h-1 w-full rounded bg-foreground/8" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TodoPreview() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-t-xl bg-secondary">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-4 w-4 items-center justify-center rounded bg-doth-emerald/40">
            <Check className="h-2.5 w-2.5 text-success/80" />
          </div>
          <div className="h-2.5 w-16 rounded bg-foreground/20" />
        </div>
        <div className="h-5 w-14 rounded-full bg-doth-emerald/30 border border-doth-emerald/20" />
      </div>
      {/* Filter tabs */}
      <div className="flex gap-2 px-4 py-2 border-b border-border">
        <div className="h-4 w-10 rounded-full bg-doth-emerald/20 border border-doth-emerald/20" />
        <div className="h-4 w-12 rounded-full bg-foreground/10" />
        <div className="h-4 w-14 rounded-full bg-foreground/10" />
      </div>
      {/* Task list */}
      <div className="flex-1 px-4 py-2 space-y-1.5">
        {[
          { done: true, w: "w-32" },
          { done: true, w: "w-28" },
          { done: false, w: "w-36" },
          { done: false, w: "w-24" },
          { done: false, w: "w-30" },
          { done: false, w: "w-20" },
        ].map((task, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 rounded-lg border border-border bg-foreground/5 px-2.5 py-1.5"
          >
            <div
              className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                task.done
                  ? "border-doth-emerald/40 bg-doth-emerald/20"
                  : "border-border bg-foreground/10"
              }`}
            >
              {task.done && <Check className="h-2 w-2 text-success/70" />}
            </div>
            <div
              className={`h-1.5 rounded ${task.w} ${
                task.done ? "bg-foreground/10 line-through" : "bg-foreground/20"
              }`}
            />
            {!task.done && i === 2 && (
              <div className="ml-auto h-3 w-10 rounded-full bg-doth-chartreuse/20 border border-doth-chartreuse/15" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function DefaultPreview() {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-t-xl bg-secondary">
      {/* Nav */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="h-4 w-4 rounded bg-primary/40" />
          <div className="h-2 w-14 rounded bg-foreground/20" />
        </div>
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-1.5 w-8 rounded bg-foreground/12" />
          ))}
        </div>
      </div>
      {/* Content blocks */}
      <div className="flex-1 p-4 space-y-3">
        <div className="space-y-1.5">
          <div className="h-3 w-3/4 rounded bg-foreground/20" />
          <div className="h-2 w-full rounded bg-foreground/8" />
          <div className="h-2 w-5/6 rounded bg-foreground/8" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-lg border border-border bg-foreground/5 p-2"
            >
              <div className="mb-1 h-8 rounded bg-primary/10" />
              <div className="mb-0.5 h-1.5 w-3/4 rounded bg-foreground/15" />
              <div className="h-1.5 w-1/2 rounded bg-foreground/8" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CategoryPreview({ category }: { category: string }) {
  const key = category.toLowerCase();

  if (key === "dashboard" || key === "saas-dashboard") return <DashboardPreview />;
  if (key === "marketing" || key === "landing-page") return <LandingPagePreview />;
  if (key === "ecommerce" || key === "ecommerce-store") return <EcommercePreview />;
  if (key === "portfolio") return <PortfolioPreview />;
  if (key === "blog" || key === "content") return <BlogPreview />;
  if (key === "productivity" || key === "todo-app") return <TodoPreview />;
  return <DefaultPreview />;
}
