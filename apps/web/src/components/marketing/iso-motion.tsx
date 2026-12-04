"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

/** Each part arrives from its own direction (`data-enter`), then the pieces inside it land one by one. */
export function assemble(root: Element, vars: gsap.TimelineVars = {}) {
  const tl = gsap.timeline({ defaults: { ease: "expo.out" }, ...vars });
  root.querySelectorAll<SVGGElement>("[data-part]").forEach((part, i) => {
    const [x, y] = (part.dataset.enter ?? "0 24").split(" ").map(Number);
    const at = i * 0.18;
    tl.from(part, { x, y, autoAlpha: 0, duration: 1.1 }, at);
    const bits = part.querySelectorAll("[data-bit]");
    if (bits.length) tl.from(bits, { autoAlpha: 0, y: -10, duration: 0.6, stagger: 0.07 }, at + 0.3);
  });
  return tl;
}

/**
 * Plays `assemble` on load or when scrolled into view. The figure renders complete without JS or
 * with reduced motion; `load` figures are hidden by CSS until GSAP has set their start state.
 */
export function IsoMotion({ play, className, children }: { play: "load" | "view"; className?: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      gsap.matchMedia().add(MOTION_OK, () => {
        assemble(el, play === "view" ? { scrollTrigger: { trigger: el, start: "top 80%", once: true } } : { delay: 0.15 });
      });
      gsap.set(el, { visibility: "visible" });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={cn(play === "load" && "motion-pending", className)}>
      {children}
    </div>
  );
}
