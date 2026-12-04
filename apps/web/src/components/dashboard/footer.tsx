import Link from "next/link";

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-border bg-card px-4 py-3 text-xs text-muted-foreground">
      <span>Copyright {new Date().getFullYear()} Sabaoth Tech Ltd</span>
      <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
      <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
      <Link href="/cookies" className="hover:text-foreground transition-colors">Cookies</Link>
      <Link href="/acceptable-use" className="hover:text-foreground transition-colors">Acceptable use</Link>
      <Link href="/dmca" className="hover:text-foreground transition-colors">DMCA</Link>
    </footer>
  );
}