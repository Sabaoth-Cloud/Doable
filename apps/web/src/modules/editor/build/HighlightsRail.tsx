"use client";

import type { ReactElement } from "react";

import { useBuildStore } from "./store/build-store";

export function HighlightsRail(): ReactElement {
  const errors = useBuildStore((s) => s.errors);

  if (errors.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto px-3 py-2 text-xs text-muted-foreground">
        No errors yet.
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-3 py-2">
      <ul className="flex flex-col gap-2">
        {errors.map((err) => (
          <li
            key={err.id}
            className="rounded-md border border-danger/60 bg-danger/30 p-2 text-xs"
          >
            <div className="flex items-center gap-2 font-mono text-danger">
              <span aria-hidden="true">x</span>
              <span>
                {err.file}
                {err.line != null ? `:${err.line}` : ""}
                {err.col != null ? `:${err.col}` : ""}
              </span>
            </div>
            <div className="mt-1 text-foreground">{err.message}</div>
            {err.resolved ? (
              <div className="mt-1 text-[10px] text-success">
                resolved
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
