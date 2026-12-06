"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MOTION_OK, assemble } from "./iso-motion";

// The studio part each step brings in, in order. The plate is there from the start.
const STEP_PARTS = [["chat"], ["preview", "data"], ["history"], ["live"]];

/**
 * On wide screens the section pins and the studio gains one part per step as you scroll.
 * Narrow screens and reduced motion get the finished studio above the steps.
 */
export function HowItWorks({ steps, figure }: { steps: { title: string; body: string }[]; figure: ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const art = el.querySelector("[data-studio]")!;
      // Only the decorative numerals dim: step text stays at full contrast.
      const nums = gsap.utils.toArray<HTMLElement>("[data-step-num]", el);
      const mm = gsap.matchMedia();

      mm.add(`${MOTION_OK} and (min-width: 1024px)`, () => {
        const tl = gsap.timeline({
          defaults: { ease: "expo.out", duration: 0.8 },
          scrollTrigger: { trigger: el, start: "top top", end: () => `+=${innerHeight * 2.2}`, pin: true, scrub: 0.6, anticipatePin: 1 },
        });
        gsap.set(nums.slice(1), { opacity: 0.32 });
        STEP_PARTS.forEach((ids, i) => {
          if (i > 0) tl.to(nums[i - 1]!, { opacity: 0.32, duration: 0.3 }, i).to(nums[i]!, { opacity: 1, duration: 0.3 }, i);
          ids.forEach((id, j) => {
            const part = art.querySelector<SVGGElement>(`[data-part="${id}"]`)!;
            const [x, y] = (part.dataset.enter ?? "0 24").split(" ").map(Number);
            tl.from(part, { x, y, autoAlpha: 0 }, i + j * 0.15);
            const bits = part.querySelectorAll("[data-bit]");
            if (bits.length) tl.from(bits, { autoAlpha: 0, y: -10, stagger: 0.08, duration: 0.5 }, i + j * 0.15 + 0.2);
          });
        });
        tl.to({}, { duration: 0.6 });
      });

      mm.add(`${MOTION_OK} and (max-width: 1023px)`, () => {
        assemble(art, { scrollTrigger: { trigger: art, start: "top 75%", once: true } });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="how-it-works" className="scroll-mt-0 bg-background">
      <div className="mx-auto grid w-full max-w-[1220px] items-center gap-10 px-4 py-20 sm:px-7 lg:min-h-[100svh] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-12">
        <div>
          <h2 className="font-display text-[clamp(2.25rem,4.4vw,3.75rem)] font-medium leading-[1.02] tracking-[-0.03em]">
            From a sentence to a live app.
          </h2>
          <ol className="mt-10 space-y-7">
            {steps.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[2.5rem_1fr] gap-x-3">
                <span aria-hidden data-step-num="" className="pt-1 font-display text-xl font-medium tabular-nums text-doth-moss">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-2xl font-medium tracking-[-0.02em]">{s.title}</h3>
                  <p className="mt-1.5 max-w-sm text-[16px] leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div data-studio="" className="order-first lg:order-none">
          {figure}
        </div>
      </div>
    </section>
  );
}
