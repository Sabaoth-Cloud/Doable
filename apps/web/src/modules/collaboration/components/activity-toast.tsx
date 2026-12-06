"use client";

import { Bot, FilePlus, Pin, Rocket, Save, Settings, Activity, Trash2, X, type LucideIcon } from "lucide-react";

interface ActivityEvent {
  id: string;
  userId: string;
  displayName: string | null;
  eventType: string;
  summary: string;
  createdAt: string;
}

interface Props {
  toasts: ActivityEvent[];
  onDismiss: (id: string) => void;
}

const EVENT_ICONS: Record<string, LucideIcon> = {
  file_save: Save,
  file_create: FilePlus,
  file_delete: Trash2,
  publish: Rocket,
  version_create: Pin,
  ai_chat: Bot,
  settings_change: Settings,
};

export function ActivityToasts({ toasts, onDismiss }: Props) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2 sm:left-auto sm:max-w-sm">
      {toasts.map((toast) => {
        const Icon = EVENT_ICONS[toast.eventType] ?? Activity;
        return (
        <div
          key={toast.id}
          className="flex items-center gap-3 rounded-lg border border-border bg-popover backdrop-blur-sm px-4 py-3 shadow-xl motion-safe:animate-in motion-safe:slide-in-from-right duration-300"
        >
          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="flex-1 min-w-0">
            <p className="text-sm text-foreground truncate">
              <span className="font-medium">{toast.displayName ?? "Someone"}</span>{" "}
              {toast.summary}
            </p>
          </div>
          <button
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss"
            className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        );
      })}
    </div>
  );
}
