"use client";

import Link from "next/link";
import { ErrorState } from "@/components/system/error-state";

export default function AuthError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <ErrorState {...props} label="Auth error" title="Couldn't sign you in">
      <Link
        href="/login"
        className="rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
      >
        Back to log in
      </Link>
    </ErrorState>
  );
}
