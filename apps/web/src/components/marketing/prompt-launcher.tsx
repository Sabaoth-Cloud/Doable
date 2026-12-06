"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

const EXAMPLES = [
  {
    label: "Booking site for a clinic",
    prompt:
      "A booking site for a small clinic. Patients pick a doctor and a time, get a confirmation email, and staff see the day's appointments.",
  },
  {
    label: "Stock tracker for a shop",
    prompt: "An inventory tracker for a shop with products, stock levels, low-stock alerts and a sales log.",
  },
  {
    label: "Client portal for a studio",
    prompt: "A client portal for a design studio where clients log in, see project status, and download files.",
  },
];

const isSignedIn = () => Boolean(localStorage.getItem("doable_access_token"));

/** Signed-in visitors skip the marketing page. */
export function SignedInRedirect() {
  const router = useRouter();
  useEffect(() => {
    if (isSignedIn()) router.replace("/dashboard");
  }, [router]);
  return null;
}

export function PromptLauncher({ id, className }: { id: string; className?: string }) {
  const [prompt, setPrompt] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    const q = `?prompt=${encodeURIComponent(text)}`;
    router.push(isSignedIn() ? `/dashboard${q}` : `/signup${q}`);
  }

  return (
    <form onSubmit={submit} className={cn("w-full", className)}>
      <div className="rounded-2xl border border-doth-blueprint bg-card p-3 text-left text-doth-ink shadow-[0_12px_32px_-16px_hsl(var(--foreground)/0.25)] focus-within:border-doth-pine">
        <label htmlFor={id} className="sr-only">
          Describe the app you want to build
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id={id}
            ref={input}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) submit(e);
            }}
            rows={2}
            maxLength={2000}
            placeholder="Describe the app you want to build"
            className="min-h-[3.5rem] flex-1 resize-none bg-transparent px-2 py-1.5 text-base text-doth-ink placeholder:text-doth-moss focus:outline-none"
          />
          <button
            type="submit"
            disabled={!prompt.trim()}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-doth-pine px-5 text-[15px] font-semibold text-doth-chartreuse transition-opacity disabled:opacity-50"
          >
            <span className="hidden sm:inline">Start building</span>
            <ArrowUp aria-hidden className="h-4 w-4 sm:hidden" />
            <span className="sr-only sm:hidden">Start building</span>
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2 border-t border-border pt-2.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setPrompt(ex.prompt);
                input.current?.focus();
              }}
              className="inline-flex min-h-11 items-center rounded-full border border-doth-blueprint bg-doth-stone px-4 text-sm text-doth-ink transition-colors hover:border-doth-pine"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
