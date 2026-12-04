import Link from "next/link";
import { DothLogo, HorizonRibbon } from "@/components/brand/brand";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Use cases", href: "/#use-cases" },
      { label: "FAQ", href: "/#faq" },
      { label: "Start building", href: "/signup" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
      { label: "Cookies", href: "/cookies" },
      { label: "Acceptable use", href: "/acceptable-use" },
      { label: "Content takedown", href: "/dmca" },
    ],
  },
  {
    title: "Support",
    links: [{ label: "Contact", href: "/contact" }],
  },
];

export function MarketingFooter() {
  return (
    <footer className="bg-doth-obsidian text-doth-alabaster">
      <HorizonRibbon className="h-3 sm:h-4" />
      <div className="mx-auto grid max-w-[1220px] gap-10 px-4 py-12 sm:px-7 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link href="/" aria-label="Doth home">
            <DothLogo />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-doth-alabaster/70">
            Describe it. Doth builds it, runs it and hosts it.
          </p>
          <p className="mt-2 text-sm text-doth-alabaster/60">by SabaothCloud</p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h2 className="text-[15px] font-semibold text-doth-chartreuse">{col.title}</h2>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-doth-alabaster/75 transition-colors hover:text-doth-alabaster">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mx-auto max-w-[1220px] border-t border-doth-hairline px-4 py-6 sm:px-7">
        <p className="text-xs text-doth-alabaster/60">Copyright {new Date().getFullYear()} Sabaoth Tech Ltd</p>
      </div>
    </footer>
  );
}
