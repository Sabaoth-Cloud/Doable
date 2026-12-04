"use client";

import { Badge } from "@/components/ui/badge";
import { Shield } from "lucide-react";
import { CategoryPreview } from "./template-previews";

interface TemplateCardProps {
  template: {
    id: string;
    name: string;
    description: string;
    category: string;
    previewImageUrl: string | null;
    isOfficial: boolean;
    fileCount: number;
  };
  onClick: () => void;
}
// --- Main component ---

export function TemplateCard({ template, onClick }: TemplateCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex w-full flex-col overflow-hidden rounded-xl border border-border bg-card text-left transition-all duration-200 hover:border-muted-foreground hover:-translate-y-0.5 hover:shadow-lg hover:shadow-foreground/10 cursor-pointer"
    >
      {/* Preview thumbnail area */}
      <div className="relative h-48 w-full overflow-hidden">
        {template.previewImageUrl ? (
          <img
            src={template.previewImageUrl}
            alt={`${template.name} preview`}
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <CategoryPreview category={template.category} />
        )}

        {/* Official badge */}
        {template.isOfficial && (
          <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full border border-border bg-card/95 px-2 py-0.5 text-foreground">
            <Shield className="h-3 w-3" />
            <span className="text-[11px] font-medium">
              Official
            </span>
          </div>
        )}
      </div>

      {/* Info section */}
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-medium text-foreground line-clamp-1 group-hover:text-foreground transition-colors">
            {template.name}
          </h3>
          <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
            {template.fileCount} {template.fileCount === 1 ? "file" : "files"}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
          {template.description}
        </p>

        <div className="mt-auto pt-1">
          <Badge
            variant="outline"
            className="rounded-full border-border bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-muted-foreground hover:bg-muted"
          >
            {template.category}
          </Badge>
        </div>
      </div>
    </button>
  );
}
