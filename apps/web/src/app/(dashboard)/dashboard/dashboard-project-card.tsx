"use client";

import { useState } from "react";
import {
  MoreHorizontal,
  Copy,
  Trash2,
  ExternalLink,
  Star,
  Pencil,
  CheckSquare,
  Square,
  Compass,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import type { ApiProject } from "@/lib/api";
import { PROJECT_DRAG_TYPE } from "@/components/dashboard/sidebar";
import { ShareDialog } from "@/modules/discover/share-dialog";
import {
  STATUS_STYLES,
  formatRelativeTime,
} from "./dashboard-constants";

export function ProjectCard({
  project,
  selected,
  onSelect,
  onStar,
  onClick,
  onDelete,
  onDuplicate,
  onRename,
  onContextMenu,
  isShared = false,
  onSharedChanged,
}: {
  project: ApiProject;
  selected: boolean;
  onSelect: (id: string, add: boolean) => void;
  onStar: () => void;
  onClick: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onRename: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
  isShared?: boolean;
  onSharedChanged?: () => void;
}) {
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const statusStyle = STATUS_STYLES[project.status] ?? STATUS_STYLES.draft!;
  const [imgFailed, setImgFailed] = useState(false);
  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  return (
    <div
      className={`group relative flex flex-col overflow-hidden rounded-xl border transition-all duration-200 cursor-pointer ${
        selected
          ? "border-ring bg-accent ring-1 ring-ring"
          : "border-border bg-card hover:border-muted-foreground/40"
      }`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(PROJECT_DRAG_TYPE, project.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      onClick={onClick}
      onContextMenu={onContextMenu}
    >
      {/* Thumbnail — real image with gradient fallback */}
      <div className="relative h-36 overflow-hidden rounded-t-xl">
        {project.thumbnail_url && !imgFailed ? (
          <img
            src={`${API_URL}${project.thumbnail_url}?v=${encodeURIComponent(project.updated_at)}`}
            alt={project.name}
            draggable={false}
            className="h-full w-full object-cover object-top rounded-t-xl"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div aria-hidden className="absolute inset-0 bg-secondary bg-[radial-gradient(circle,hsl(var(--foreground)/0.12)_1px,transparent_1px)] [background-size:16px_16px]">
            <span className="absolute bottom-2 right-3 font-display text-5xl font-semibold leading-none text-foreground/15 select-none">
              {project.name?.charAt(0)?.toUpperCase() ?? "A"}
            </span>
          </div>
        )}

        {/* Selection checkbox */}
        <button
          className={`absolute top-2.5 left-2.5 flex h-6 w-6 items-center justify-center rounded transition-all ${
            selected
              ? "bg-primary text-primary-foreground opacity-100"
              : "bg-foreground/30 backdrop-blur-sm text-background opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          }`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(project.id, e.metaKey || e.ctrlKey);
          }}
        >
          {selected ? <CheckSquare className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
        </button>

        {/* Star button */}
        <button
          className={`absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full transition-all ${
            project.starred
              ? "bg-yellow-500/20 text-yellow-400 opacity-100"
              : "bg-foreground/30 backdrop-blur-sm text-background hover:bg-foreground/50 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          }`}
          aria-label={project.starred ? "Unstar" : "Star"}
          onClick={(e) => { e.stopPropagation(); onStar(); }}
        >
          <Star className={`h-3.5 w-3.5 ${project.starred ? "fill-yellow-400 text-yellow-400" : ""}`} />
        </button>

        {/* Quick actions */}
        <div className="absolute bottom-2.5 right-2.5 flex gap-1 opacity-0 transition-all group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100" onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={`Actions for ${project.name}`} className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground/40 backdrop-blur-sm text-background hover:bg-foreground/60 transition-all">
              <MoreHorizontal className="h-3.5 w-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={onClick}>
                <ExternalLink className="mr-2 h-3.5 w-3.5" /> Open in editor
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onRename}>
                <Pencil className="mr-2 h-3.5 w-3.5" /> Rename
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDuplicate}>
                <Copy className="mr-2 h-3.5 w-3.5" /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onStar()}>
                <Star className="mr-2 h-3.5 w-3.5" /> {project.starred ? "Unstar" : "Star"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShareDialogOpen(true)}>
                <Compass className="mr-2 h-3.5 w-3.5" />
                {isShared ? "Update Discover listing" : "Share to Discover"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={onDelete}>
                <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Info */}
      <div className="flex items-center gap-2.5 px-3.5 py-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h3 className="font-sans text-sm font-semibold text-foreground leading-tight line-clamp-1">{project.name}</h3>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none ${statusStyle.className}`}>
              {statusStyle.label}
            </span>
            <span className="text-xs text-muted-foreground">{formatRelativeTime(project.updated_at)}</span>
            {isShared && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] font-medium leading-none text-muted-foreground"
                title="Shared to Discover"
              >
                <Compass className="h-2.5 w-2.5" />
                Discover
              </span>
            )}
          </div>
        </div>
      </div>

      <ShareDialog
        open={shareDialogOpen}
        onOpenChange={setShareDialogOpen}
        projectId={project.id}
        projectName={project.name}
        projectDescription={project.description}
        alreadyShared={isShared}
        initialTitle={project.name}
        onChanged={onSharedChanged}
      />
    </div>
  );
}
