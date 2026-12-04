import Link from "next/link";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { marketingFonts } from "@/components/marketing/fonts";

const PAGES = [
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Cookies", href: "/cookies" },
  { label: "Acceptable use", href: "/acceptable-use" },
  { label: "Content takedown", href: "/dmca" },
  { label: "Contact", href: "/contact" },
];

export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`light ${marketingFonts} flex min-h-screen flex-col bg-background text-foreground [color-scheme:light]`}>
      <MarketingNav />
      <div className="border-y border-border">
        <nav aria-label="Legal" className="mx-auto flex max-w-[1220px] gap-6 overflow-x-auto px-4 py-1 sm:px-7">
          {PAGES.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="inline-flex min-h-11 items-center whitespace-nowrap text-[15px] font-medium text-doth-moss transition-colors hover:text-doth-ink"
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </div>
      <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-10 sm:px-7 sm:py-14">
        <article className="legal-article mx-auto max-w-3xl rounded-2xl border border-border bg-card px-5 py-8 sm:px-12 sm:py-12">
          {children}
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
