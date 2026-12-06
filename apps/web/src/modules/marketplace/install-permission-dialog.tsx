"use client";

import { useState } from "react";
import { Sparkles, Shield, BookOpen, Plug, AlertCircle, Loader2, Check, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { MarketplaceListing } from "./use-marketplace";

interface Row {
  key: string;
  label: string;
  detail: string;
  Icon: typeof Sparkles;
  muted?: boolean;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function deriveRows(listing: MarketplaceListing): Row[] {
  const rows: Row[] = [];
  if (listing.skill_count > 0) {
    rows.push({ key: "skills", Icon: Sparkles, label: `Adds ${plural(listing.skill_count, "skill")}`, detail: "Instructions Doth AI can use when they fit the task." });
  }
  if (listing.rule_count > 0) {
    rows.push({ key: "rules", Icon: Shield, label: `Adds ${plural(listing.rule_count, "rule")}`, detail: "Context Doth AI follows for matching files. Rules don't run code." });
  }
  if (listing.knowledge_count > 0) {
    rows.push({ key: "knowledge", Icon: BookOpen, label: `Adds ${plural(listing.knowledge_count, "knowledge file")}`, detail: "Reference text Doth AI reads when it's relevant." });
  }
  // Bundles never carry connectors (the API strips them), so nothing is installed for these.
  if (listing.connector_count > 0) {
    rows.push({ key: "connectors", Icon: Plug, muted: true, label: `${plural(listing.connector_count, "MCP connector")} not included`, detail: "The publisher uses them, but they aren't copied. Add any you need in workspace settings." });
  }
  return rows;
}

export interface InstallPermissionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listing: MarketplaceListing;
  onConfirm: () => Promise<void>;
}

export function InstallPermissionDialog({ open, onOpenChange, listing, onConfirm }: InstallPermissionDialogProps) {
  const [state, setState] = useState<"idle" | "installing" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const rows = deriveRows(listing);
  const installable = rows.some((r) => !r.muted);

  async function handleConfirm() {
    setState("installing");
    setError(null);
    try {
      await onConfirm();
      setState("done");
      setTimeout(() => onOpenChange(false), 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't install this environment. Try again.");
      setState("error");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Install {listing.title}?</DialogTitle>
          <DialogDescription>
            Doth adds a copy of it to this workspace. The publisher can&apos;t change your copy.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2 py-2">
          {rows.map((row) => (
            <li key={row.key} className={cn("flex items-start gap-3 rounded-lg border border-border p-3", row.muted && "border-dashed")}>
              <row.Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div>
                <p className={cn("text-sm", row.muted ? "text-muted-foreground" : "text-foreground")}>{row.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{row.detail}</p>
              </div>
            </li>
          ))}
          {!installable && (
            <li className="rounded-lg border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
              There&apos;s nothing to install. This environment has no skills, rules or knowledge files.
            </li>
          )}
        </ul>

        {state === "error" && error && (
          <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={state === "installing"}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} disabled={state === "installing" || state === "done" || !installable}>
            {state === "installing" ? (
              <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Installing</>
            ) : state === "done" ? (
              <><Check className="mr-1.5 h-3.5 w-3.5" /> Installed</>
            ) : (
              <><Download className="mr-1.5 h-3.5 w-3.5" /> Install</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
