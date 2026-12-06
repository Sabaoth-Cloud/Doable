"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { useBuildStore } from "./store/build-store";

const COLLAPSED_HEIGHT_CLASS = "max-h-24";
const EXPANDED_HEIGHT_CLASS = "max-h-96";

export function LogTail(): ReactElement {
  const lines = useBuildStore((s) => s.rawLogLines);
  const [expanded, setExpanded] = useState(false);
  const [stickToBottom, setStickToBottom] = useState(true);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!stickToBottom) return;
    const el = containerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines, stickToBottom, expanded]);

  const onScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
    setStickToBottom(atBottom);
  };

  return (
    <div className="border-t border-border">
      <div className="flex items-center justify-between px-3 py-1 text-xs text-muted-foreground">
        <span>Logs ({lines.length})</span>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="rounded border border-border px-2 py-0.5 text-[10px] hover:bg-muted"
        >
          {expanded ? "collapse" : "expand"}
        </button>
      </div>
      <div
        ref={containerRef}
        onScroll={onScroll}
        className={`overflow-y-auto bg-muted px-3 py-1 font-mono text-[11px] leading-tight text-foreground ${
          expanded ? EXPANDED_HEIGHT_CLASS : COLLAPSED_HEIGHT_CLASS
        }`}
      >
        {lines.length === 0 ? (
          <div className="text-muted-foreground">No log output yet.</div>
        ) : (
          lines.map((line) => {
            const tagColour =
              line.source === "stderr"
                ? "text-danger"
                : line.source === "system"
                  ? "text-warning"
                  : "text-muted-foreground";
            return (
              <div key={line.id} className="whitespace-pre-wrap break-words">
                <span className={tagColour}>[{line.source}]</span>{" "}
                <span>{line.text}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
