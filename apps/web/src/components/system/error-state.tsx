"use client";

import { useEffect, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

/** Shared body for the route error boundaries. */
export function ErrorState({
  error,
  reset,
  label,
  title = "Something went wrong",
  children,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  label: string;
  title?: string;
  children?: ReactNode;
}) {
  useEffect(() => {
    console.error(`${label}:`, error);
  }, [error, label]);

  return (
    <div role="alert" className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-danger/10">
        <AlertTriangle aria-hidden className="h-6 w-6 text-danger" />
      </div>
      <h2 className="mb-2 font-display text-xl font-semibold text-foreground">{title}</h2>
      <p className="mb-6 max-w-md text-sm text-muted-foreground">
        Doth hit an unexpected error. Try again, or reload the page.
        {error.digest && <span className="mt-1 block font-mono text-xs">Reference: {error.digest}</span>}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          onClick={reset}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Try again
        </button>
        {children}
      </div>
    </div>
  );
}
