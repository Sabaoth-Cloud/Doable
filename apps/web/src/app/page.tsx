import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { HorizonRibbon } from "@/components/brand/brand";
import { marketingFonts } from "@/components/marketing/fonts";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { IsoArt, IsoFigure } from "@/components/marketing/iso-figure";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { PromptLauncher, SignedInRedirect } from "@/components/marketing/prompt-launcher";
import { UseCases, type Persona } from "@/components/marketing/use-cases";

const STEPS = [
  { title: "Describe it", body: "Say what the app is for and who uses it. Doth turns that into a short plan you can approve or change." },
  { title: "Watch it build", body: "Doth writes the app, sets up its database and runs it next to the chat. You see real screens, not mockups." },
  { title: "Refine it", body: "Ask for changes in plain words, or click anything in the preview. Every change is saved, so any of them can be undone." },
  { title: "Publish it", body: "One click puts your app on a Doth web address you can share. Use your own domain when you're ready." },
];

const PERSONAS: Persona[] = [
  {
    id: "founders",
    tab: "Founders",
    title: "Test your idea with a real product.",
    body: "Put a working app in front of customers before you hire anyone, and change it the same day they give feedback.",
    features: ["Sign-up and log-in for your users", "Data saved for you", "A web address to share", "Your own domain"],
    figure: <IsoArt name="founders" />,
  },
  {
    id: "freelancers",
    tab: "Freelancers",
    title: "Start client projects from a working app.",
    body: "Get to a first version in one sitting, then open the code and finish it your way. Hand it over through GitHub or a download.",
    features: ["Full code editor", "Send to GitHub", "A workspace per client", "Edit live with your team"],
    figure: <IsoArt name="freelancers" />,
  },
  {
    id: "teams",
    tab: "Operations teams",
    title: "Build the tool your team needs this week.",
    body: "Dashboards, trackers and internal tools without a ticket in the engineering queue. Connect the services you already use.",
    features: ["Owner, admin, member and viewer roles", "Two-factor login and audit logs", "Slack, Notion and Google Workspace", "Each app runs in isolation"],
    figure: <IsoArt name="teams" />,
  },
];

const INCLUDED = [
  { title: "AI, database and hosting", body: "All on your plan. Nothing to sign up for elsewhere and no keys to paste in." },
  { title: "Every change can be undone", body: "Doth keeps a version at each step. Go back to any of them in one click." },
  { title: "Your code is yours", body: "See every file, edit it directly, and export it to GitHub or as a download." },
  { title: "Safe by default", body: "Each app runs apart from the others and from Doth itself." },
];

const ALSO = [
  "Real-time collaboration",
  "Click-to-edit in the preview",
  "Custom domains",
  "Integrations with the tools you use",
  "Presentations, spreadsheets and documents from chat",
  "Apps that install on a phone",
  "Visitor analytics",
];

const FAQ = [
  { q: "Do I need my own AI account or keys?", a: "No. Doth includes the AI. You pick a model in the builder and your usage counts against your plan's credits." },
  { q: "Do I need to know how to code?", a: "No. You can build entirely by describing what you want. If you do code, the full editor is there." },
  { q: "Who owns what I build?", a: "You do. You can export your app's code to GitHub or download it at any time." },
  {
    q: "What is a credit, and what if I run out?",
    a: "Credits measure AI usage: each request to build or change your app uses some. If you run out, your apps stay live and your work is safe. You can add credits or upgrade to keep building.",
  },
  { q: "Where is my app hosted?", a: "On SabaothCloud, at a Doth web address. You can connect your own domain." },
];

const container = "mx-auto w-full max-w-[1220px] px-4 sm:px-7";
const h2 = "font-display text-[clamp(2.25rem,4.4vw,3.75rem)] font-medium leading-[1.02] tracking-[-0.03em]";
// The hero figure is 640x720: its database base drops 30% of its height through the ribbon.
const heroFigure = "w-[min(76vw,340px)] lg:w-[min(40vw,560px)]";

export default function HomePage() {
  return (
    <div className={`light ${marketingFonts} min-h-screen bg-background text-foreground [color-scheme:light]`}>
      <SignedInRedirect />
      <noscript>
        <style>{".motion-pending{visibility:visible}"}</style>
      </noscript>

      <section className="relative flex min-h-[100svh] flex-col">
        <MarketingNav />
        <div className={`${container} flex flex-1 flex-col justify-center pb-[calc(min(76vw,340px)*0.82)] pt-4 lg:pb-12`}>
          <h1 className="max-w-[17ch] font-display text-[clamp(2.5rem,5vw,4.5rem)] font-medium leading-[1] tracking-[-0.035em]">
            Built for ideas that can&apos;t wait on a development team.
          </h1>
          <p className="mt-5 max-w-[34rem] text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
            Describe your app in plain English. Doth plans it, builds it, shows it running beside the chat, and puts it on the web
            when you&apos;re ready.
          </p>
          <PromptLauncher id="hero-prompt" className="mt-7 max-w-[40rem]" />
          <p className="mt-3 text-sm text-muted-foreground">Free to start. No AI keys or hosting to set up.</p>
        </div>

        <div className="relative z-20">
          <IsoFigure
            name="hero"
            play="load"
            className={`pointer-events-none absolute bottom-full right-3 translate-y-[30%] lg:right-[max(1.75rem,calc((100vw-1220px)/2+1.75rem))] ${heroFigure}`}
          />
          <HorizonRibbon notches />
        </div>
        <div className="bg-doth-obsidian text-doth-alabaster">
          <div className={`${container} flex items-end justify-between gap-6 pb-8 pt-[calc(min(76vw,340px)*0.38)] lg:min-h-[9.5rem] lg:pt-8`}>
            <p className="max-w-[26rem] text-[16px] leading-relaxed text-doth-alabaster/80">
              Doth is an AI app builder from SabaothCloud. The AI, the database and the hosting are included, so the only thing you
              bring is the idea.
            </p>
            <Link
              href="#how-it-works"
              aria-label="How it works"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-doth-hairline text-doth-alabaster transition-colors hover:border-doth-chartreuse hover:text-doth-chartreuse"
            >
              <ArrowDown aria-hidden className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      <main>
        <HowItWorks steps={STEPS} figure={<IsoArt name="studio" />} />

        <UseCases personas={PERSONAS} />

        <section className="border-y border-border bg-doth-stone/60">
          <div className={`${container} grid gap-12 py-20 md:py-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]`}>
            <h2 className={h2}>Everything a live app needs comes with it.</h2>
            <div>
              <dl className="grid gap-x-10 sm:grid-cols-2">
                {INCLUDED.map((d) => (
                  <div key={d.title} className="border-t border-doth-blueprint py-6">
                    <dt className="font-display text-xl font-medium tracking-[-0.015em]">{d.title}</dt>
                    <dd className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{d.body}</dd>
                  </div>
                ))}
              </dl>
              <h3 className="mt-6 text-[15px] font-semibold">Also in every workspace</h3>
              <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-muted-foreground">
                {ALSO.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="faq" className={`${container} scroll-mt-6 grid gap-10 py-20 md:grid-cols-[0.8fr_1.2fr] md:py-28`}>
          <h2 className={h2}>Questions</h2>
          <div className="divide-y divide-border border-y border-border">
            {FAQ.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-medium [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span
                    aria-hidden
                    className="relative h-4 w-4 shrink-0 before:absolute before:left-0 before:top-1/2 before:h-px before:w-4 before:bg-current after:absolute after:left-1/2 after:top-0 after:h-4 after:w-px after:bg-current after:transition-transform group-open:after:scale-y-0"
                  />
                </summary>
                <p className="max-w-xl pb-5 text-[16px] leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-doth-obsidian text-doth-alabaster">
          <HorizonRibbon />
          <div className={`${container} grid gap-10 py-20 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:items-center md:py-24`}>
            <div>
              <h2 className={h2}>Your idea, live on the web.</h2>
              <p className="mt-4 text-[17px] text-doth-alabaster/80">Describe it once. Refine it as much as you like.</p>
              <PromptLauncher id="cta-prompt" className="mt-8 max-w-[36rem]" />
            </div>
            <IsoFigure name="live" className="mx-auto w-full max-w-md" />
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
