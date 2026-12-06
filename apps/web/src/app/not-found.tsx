import Link from "next/link";
import { DothMark } from "@/components/brand/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <DothMark className="mb-4 h-12 w-12" />
      <h2 className="mb-2 font-display text-xl font-semibold text-foreground">Page not found</h2>
      <p className="mb-6 text-sm text-muted-foreground">This page doesn&apos;t exist or has moved.</p>
      <Link
        href="/dashboard"
        className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        Back to dashboard
      </Link>
    </div>
  );
}
