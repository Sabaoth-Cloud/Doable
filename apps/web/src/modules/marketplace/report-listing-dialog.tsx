"use client";

import { useState } from "react";
import { Loader2, Check, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";

/**
 * Lightweight report-this-listing dialog. Backed by
 * `POST /marketplace/listings/:id/report`. The reason taxonomy is fixed
 * server-side (see marketplace_reports.reason CHECK constraint).
 */

const REASONS = [
  { id: "spam", label: "Spam or low effort" },
  { id: "malware", label: "Harmful or malicious" },
  { id: "broken", label: "Broken or non-functional" },
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "copyright", label: "Copyright or trademark problem" },
  { id: "other", label: "Other" },
] as const;

type Reason = typeof REASONS[number]["id"];

export interface ReportListingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listingId: string;
  listingTitle: string;
}

export function ReportListingDialog({
  open,
  onOpenChange,
  listingId,
  listingTitle,
}: ReportListingDialogProps) {
  const [reason, setReason] = useState<Reason>("spam");
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function reset() {
    setReason("spam");
    setDetail("");
    setError(null);
    setDone(false);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/marketplace/listings/${listingId}/report`, {
        method: "POST",
        body: JSON.stringify({ reason, detail: detail.trim() || undefined }),
      });
      setDone(true);
      setTimeout(() => {
        onOpenChange(false);
        reset();
      }, 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send the report. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Report this listing</DialogTitle>
          <DialogDescription>
            Tell us what&apos;s wrong with {listingTitle}. A moderator reviews every report.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div>
            <p id="report-reason" className="mb-1 block text-xs font-medium text-muted-foreground">Reason</p>
            <div role="group" aria-labelledby="report-reason" className="grid grid-cols-1 gap-1">
              {REASONS.map((r) => {
                const active = reason === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setReason(r.id)}
                    aria-pressed={active}
                    className={cn(
                      "flex items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition-colors",
                      active ? "border-foreground/40 bg-secondary text-foreground" : "border-border text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    {r.label}
                    {active && <Check aria-hidden className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="report-detail" className="mb-1 block text-xs font-medium text-muted-foreground">
              Details (optional)
            </label>
            <Textarea
              id="report-detail"
              rows={3}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="Anything that helps a moderator check it"
              maxLength={2000}
            />
          </div>

          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
          {done && (
            <p role="status" className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
              <Check aria-hidden className="h-4 w-4" />
              Thanks. We got your report.
            </p>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || done}>
            {busy ? (
              <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Sending</>
            ) : done ? (
              "Sent"
            ) : (
              "Send report"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
