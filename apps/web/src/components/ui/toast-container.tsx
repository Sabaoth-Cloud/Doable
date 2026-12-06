"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Toast } from "@/hooks/use-toasts";

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-4">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === "success" ? "status" : "alert"}
          className={cn(
            "flex items-center gap-3 rounded-lg border bg-popover px-4 py-3 text-popover-foreground shadow-lg motion-safe:animate-in motion-safe:slide-in-from-bottom-2",
            toast.type === "success" ? "border-success/40" : "border-danger/40"
          )}
        >
          {toast.type === "success" ? (
            <Check aria-hidden className="h-4 w-4 shrink-0 text-success" />
          ) : (
            <X aria-hidden className="h-4 w-4 shrink-0 text-danger" />
          )}
          <span className="text-sm">{toast.message}</span>
          <button
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss"
            className="ml-auto shrink-0 opacity-60 hover:opacity-100"
          >
            <X aria-hidden className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
