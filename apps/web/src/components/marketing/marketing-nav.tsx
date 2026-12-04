import Link from "next/link";
import { Menu } from "lucide-react";
import { DothLogo } from "@/components/brand/brand";

const LINKS = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Use cases", href: "/#use-cases" },
  { label: "FAQ", href: "/#faq" },
];

const linkClass = "text-[15px] font-medium text-doth-moss transition-colors hover:text-doth-ink";
const ctaClass =
  "inline-flex h-11 items-center rounded-xl bg-doth-pine px-5 text-[15px] font-semibold text-doth-chartreuse";

export function MarketingNav() {
  return (
    <nav aria-label="Main" className="relative z-30 mx-auto flex w-full max-w-[1220px] items-center justify-between gap-4 px-4 py-4 sm:px-7 sm:py-6">
      <Link href="/" aria-label="Doth home" className="text-doth-ink">
        <DothLogo byline />
      </Link>

      <div className="hidden items-center gap-7 min-[900px]:flex">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={linkClass}>
            {l.label}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link href="/login" className={`${linkClass} hidden px-2 sm:inline`}>
          Log in
        </Link>
        <Link href="/signup" className={ctaClass}>
          Start building
        </Link>
        <details className="relative min-[900px]:hidden">
          <summary
            aria-label="Menu"
            className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-lg border border-doth-blueprint text-doth-ink [&::-webkit-details-marker]:hidden"
          >
            <Menu aria-hidden className="h-5 w-5" />
          </summary>
          <div className="absolute right-0 top-12 z-50 flex w-56 flex-col gap-1 rounded-xl border border-doth-blueprint bg-card p-2 shadow-lg">
            {[...LINKS, { label: "Log in", href: "/login" }].map((l) => (
              <Link key={l.href} href={l.href} className={`${linkClass} rounded-md px-3 py-2.5 hover:bg-doth-stone`}>
                {l.label}
              </Link>
            ))}
          </div>
        </details>
      </div>
    </nav>
  );
}
