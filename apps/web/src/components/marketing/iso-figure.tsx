import { cn } from "@/lib/utils";
import { FIGURES, type FigureName } from "./landing-art";
import { IsoMotion } from "./iso-motion";

/** One isometric figure, rendered on the server so its art stays out of the client bundle. */
export function IsoArt({ name, className }: { name: FigureName; className?: string }) {
  const f = FIGURES[name];
  const html = f.parts.map((p) => `<g data-part="${p.id}" data-enter="${p.enter.join(" ")}">${p.svg}</g>`).join("");
  return <svg viewBox={f.viewBox} role="img" aria-label={f.label} className={cn("iso-svg", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function IsoFigure({ name, play = "view", className }: { name: FigureName; play?: "load" | "view"; className?: string }) {
  return (
    <IsoMotion play={play} className={className}>
      <IsoArt name={name} />
    </IsoMotion>
  );
}
