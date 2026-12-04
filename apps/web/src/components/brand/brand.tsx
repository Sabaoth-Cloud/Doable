import { cn } from "@/lib/utils";

const RIBBON = ["#C8F542", "#4ADE80", "#10B981", "#043927"] as const;

export function DothMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" aria-hidden className={cn("h-8 w-8 shrink-0", className)}>
      <rect width="36" height="36" rx="9" fill="#043927" />
      <path d="M11 9H19.5C24.2 9 28 12.8 28 17.5V18.5C28 23.2 24.2 27 19.5 27H11V9Z" stroke="#F4F2EC" strokeWidth="2.6" />
      <circle cx="17.5" cy="18" r="3" fill="#C8F542" />
    </svg>
  );
}

export function DothLogo({ byline = false, className }: { byline?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <DothMark />
      <span className="font-display text-2xl font-semibold leading-none tracking-[-0.025em]">Doth</span>
      {byline && (
        <span className="hidden pt-1 text-sm opacity-70 min-[900px]:inline">
          by SabaothCloud
        </span>
      )}
    </span>
  );
}

/** The four-band horizon. `notches` adds the small markers on each band's top edge. */
export function HorizonRibbon({ notches = false, className }: { notches?: boolean; className?: string }) {
  return (
    <div aria-hidden className={cn("relative flex h-6 flex-col sm:h-11", className)}>
      {RIBBON.map((c) => (
        <span key={c} className="relative flex-1" style={{ backgroundColor: c }}>
          {notches &&
            ["left-[6%]", "right-[6%]"].map((pos) => (
              <span
                key={pos}
                className={cn("absolute -top-[5px] h-[6px] w-[10px]", pos)}
                style={{ backgroundColor: c, clipPath: "polygon(50% 0, 100% 100%, 0 100%)" }}
              />
            ))}
        </span>
      ))}
    </div>
  );
}
