"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";
import { MOTION_OK, assemble } from "./iso-motion";

export type Persona = { id: string; tab: string; title: string; body: string; features: string[]; figure: ReactNode };

/** One section, three audiences: a tab per persona, each with its own figure that assembles when shown. */
export function UseCases({ personas }: { personas: Persona[] }) {
  const [active, setActive] = useState(0);
  const root = useRef<HTMLElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const { contextSafe } = useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const first = root.current!.querySelector("[data-figure]")!;
        assemble(first, { scrollTrigger: { trigger: first, start: "top 80%", once: true } });
      });
    },
    { scope: root },
  );

  const show = contextSafe((i: number) => {
    setActive(i);
    const fig = root.current!.querySelectorAll("[data-figure]")[i];
    if (fig && matchMedia(MOTION_OK).matches) assemble(fig);
  });

  function onKey(e: KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + personas.length) % personas.length;
    show(next);
    tabs.current[next]?.focus();
  }

  return (
    <section ref={root} id="use-cases" className="mx-auto w-full max-w-[1220px] scroll-mt-6 px-4 py-20 sm:px-7 md:py-28">
      <h2 className="max-w-3xl font-display text-[clamp(2.25rem,4.4vw,3.75rem)] font-medium leading-[1.02] tracking-[-0.03em]">
        Whoever has the idea gets to build it.
      </h2>
      <div role="tablist" aria-label="Who Doth is for" onKeyDown={onKey} className="mt-10 flex flex-wrap gap-2 border-b border-border pb-4">
        {personas.map((p, i) => (
          <button
            key={p.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            id={`tab-${p.id}`}
            role="tab"
            type="button"
            aria-selected={i === active}
            aria-controls={`panel-${p.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => show(i)}
            className={cn(
              "h-11 rounded-full px-5 text-[15px] font-medium transition-colors",
              i === active ? "bg-doth-pine text-doth-chartreuse" : "text-doth-moss hover:bg-doth-stone hover:text-doth-ink",
            )}
          >
            {p.tab}
          </button>
        ))}
      </div>
      {personas.map((p, i) => (
        <div
          key={p.id}
          id={`panel-${p.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${p.id}`}
          hidden={i !== active}
          className="mt-10 grid gap-10 md:grid-cols-2 md:items-center"
        >
          <div>
            <h3 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.08] tracking-[-0.025em]">{p.title}</h3>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted-foreground">{p.body}</p>
            <ul className="mt-8 grid max-w-md gap-x-6 sm:grid-cols-2">
              {p.features.map((f) => (
                <li key={f} className="border-t border-border py-3 text-[15px]">
                  {f}
                </li>
              ))}
            </ul>
            <Link href="/signup" className="mt-8 inline-flex h-12 items-center rounded-xl bg-doth-pine px-6 text-[15px] font-semibold text-doth-chartreuse">
              Start building
            </Link>
          </div>
          <div data-figure="">{p.figure}</div>
        </div>
      ))}
    </section>
  );
}
