import Link from "next/link";
import { Compass, Store, Rocket, Share2, Download, Sparkles, ArrowRight } from "lucide-react";

export const metadata = {
  title: "Discover vs Marketplace | Doth",
  description: "What Deploy, Discover and Marketplace each share, and when to use each.",
};

const PLACES = [
  {
    icon: Rocket,
    title: "Deploy",
    lead: <>Puts your app on a public address.</>,
    points: ["Anyone with the address can use the app", "It stays in your account", "Other people can't copy or install it"],
  },
  {
    icon: Compass,
    title: "Share to Discover",
    lead: <>Lists your <strong>whole app</strong> in the community feed.</>,
    points: ["Other people can browse and remix it", "A remix copies your code into their workspace", "Free, and it shows up straight away"],
  },
  {
    icon: Store,
    title: "List on Marketplace",
    lead: <>Packages your <strong>AI setup</strong> as a bundle others can install.</>,
    points: ["Skills, rules, knowledge and MCP connectors", "Installs into anyone's workspace", "You can update or remove the listing later"],
  },
];

const GLOSSARY = [
  ["App", "Everything you build in the editor: its code, pages and components."],
  ["Environment", "The AI setup around your editor: skills (instructions), rules (always-on context), knowledge files and MCP connectors."],
  ["Remix", "A copy of someone else's app in your account. The copy is yours to change."],
  ["Install", "Adds a Marketplace environment to one of your workspaces. Installs are versioned, and you can update or remove one at any time."],
  ["MCP connector", "Lets the AI use another service, such as Slack, GitHub or a database, through the Model Context Protocol standard."],
];

const STANDARDS = [
  ["Agent Skills", "SKILL.md", "with frontmatter"],
  ["Model Context Protocol (MCP)", "mcp.json", "server configuration"],
  ["Cursor rules", ".mdc", "rule files"],
  ["Claude Code plugins", "plugin.json", "manifest layout"],
];

export default function DiscoverVsMarketplacePage() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 lg:py-12">
        <div className="mb-10">
          <Link href="/help" className="mb-2 inline-block text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Help</Link>
          <h1 className="mb-3 text-3xl font-semibold tracking-tight text-foreground">Discover vs Marketplace</h1>
          <p className="text-muted-foreground">Doth has three ways to share what you make. Here is how they differ.</p>
        </div>

        <div className="mb-12 grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLACES.map(({ icon: Icon, title, lead, points }) => (
            <div key={title} className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex items-center gap-2">
                <div className="rounded-md bg-primary/10 p-1.5"><Icon className="h-4 w-4 text-primary" /></div>
                <h2 className="font-semibold text-foreground">{title}</h2>
              </div>
              <p className="mb-3 text-sm text-muted-foreground">{lead}</p>
              <ul className="list-disc space-y-1.5 pl-4 text-xs text-muted-foreground marker:text-border">
                {points.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </div>
          ))}
        </div>

        <section className="mb-12">
          <h2 className="mb-4 text-xl font-semibold text-foreground">Which should I use?</h2>
          <div className="space-y-3">
            <DecisionRow icon={Rocket} q="I want to send a friend a working app." a="Deploy it and share the address." />
            <DecisionRow icon={Share2} q="I want others to use my app as a starting point." a="Share it to Discover." />
            <DecisionRow icon={Download} q="I built a useful set of skills and rules and want others to install them." a="List it on Marketplace." />
          </div>
        </section>

        <section className="mb-12">
          <h2 className="mb-4 text-xl font-semibold text-foreground">Glossary</h2>
          <dl className="space-y-3 text-sm">
            {GLOSSARY.map(([term, text]) => (
              <div key={term} className="rounded-lg border border-border bg-card p-4">
                <dt className="font-medium text-foreground">{term}</dt>
                <dd className="mt-1 text-muted-foreground">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mb-12">
          <h2 className="mb-4 text-xl font-semibold text-foreground">Formats bundles use</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Marketplace bundles use open file formats, so the same bundle also works in other tools that read them.
          </p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {STANDARDS.map(([name, file, rest]) => (
              <li key={name}>
                <span className="font-medium text-foreground">{name}:</span>
                <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">{file}</code>{rest}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href="/discover" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent">
            <Compass className="h-4 w-4" /> Browse Discover <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href="/marketplace" className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent">
            <Store className="h-4 w-4" /> Browse Marketplace <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link href="/marketplace/new" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
            <Sparkles className="h-4 w-4" /> List your environment
          </Link>
        </div>
      </div>
    </div>
  );
}

function DecisionRow({ icon: Icon, q, a }: { icon: React.ComponentType<{ className?: string }>; q: string; a: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div className="flex-1">
        <p className="text-sm text-foreground">{q}</p>
        <p className="mt-1 text-sm text-muted-foreground">{a}</p>
      </div>
    </div>
  );
}
