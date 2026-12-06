"use client";

import { useState } from "react";
import { Upload, Link as LinkIcon, FileCode, AlertCircle, Loader2, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";

type Tab = "json" | "zip" | "url";

const TABS: { id: Tab; label: string; Icon: typeof Upload }[] = [
  { id: "json", label: "Exported file", Icon: FileCode },
  { id: "zip", label: "Zip", Icon: Upload },
  { id: "url", label: "GitHub", Icon: LinkIcon },
];

export interface ImportBundleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
}

export function ImportBundleDialog({ open, onOpenChange, workspaceId }: ImportBundleDialogProps) {
  const [tab, setTab] = useState<Tab>("json");
  const [jsonText, setJsonText] = useState("");
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function reset() {
    setJsonText("");
    setZipFile(null);
    setUrl("");
    setError(null);
    setDone(false);
  }

  async function handleImport() {
    setBusy(true);
    setError(null);
    const base = `/workspaces/${workspaceId}/environments`;
    try {
      if (tab === "json") {
        let parsed: unknown;
        try {
          parsed = JSON.parse(jsonText);
        } catch {
          throw new Error("That isn't valid JSON. Paste the whole exported file.");
        }
        await apiFetch(`${base}/import`, { method: "POST", body: JSON.stringify(parsed) });
      } else if (tab === "zip") {
        if (!zipFile) throw new Error("Choose a .zip file first.");
        const fd = new FormData();
        fd.append("file", zipFile);
        fd.append("format", "standards.zip.v1");
        await apiFetch(`${base}/import-bundle`, { method: "POST", body: fd });
      } else {
        await apiFetch(`${base}/import-url`, { method: "POST", body: JSON.stringify({ url: url.trim() }) });
      }
      setDone(true);
      setTimeout(() => {
        onOpenChange(false);
        reset();
      }, 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't import that. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const canSubmit =
    !busy &&
    !done &&
    ((tab === "json" && jsonText.trim().length > 0) || (tab === "zip" && !!zipFile) || (tab === "url" && url.trim().length > 0));

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Import an environment</DialogTitle>
          <DialogDescription>
            Skills, rules and knowledge files are added to this workspace straight away. MCP connectors aren&apos;t imported.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div role="group" aria-label="Source" className="flex gap-1 rounded-lg border border-border bg-card p-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => { setTab(t.id); setError(null); }}
                aria-pressed={tab === t.id}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                  tab === t.id ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <t.Icon aria-hidden className="h-3.5 w-3.5" />
                {t.label}
              </button>
            ))}
          </div>

          {tab === "json" && (
            <div className="space-y-1.5">
              <Textarea
                rows={10}
                aria-label="Exported environment JSON"
                placeholder='{"version":"1.0.0","environment":{"name":"My environment"}}'
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                className="font-mono text-xs"
              />
              <p className="text-xs text-muted-foreground">Paste a file saved with Export on an environment card.</p>
            </div>
          )}

          {tab === "zip" && (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border px-4 py-6 text-center transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-muted/40">
              <Upload aria-hidden className="h-6 w-6 text-muted-foreground" />
              <span className="break-all text-sm text-foreground">{zipFile ? zipFile.name : "Choose a .zip file"}</span>
              <span className="text-xs text-muted-foreground">A Standards Zip with SKILL.md skills, .mdc rules and knowledge files.</span>
              <input
                type="file"
                accept=".zip,application/zip"
                className="sr-only"
                onChange={(e) => setZipFile(e.target.files?.[0] ?? null)}
              />
            </label>
          )}

          {tab === "url" && (
            <div className="space-y-1.5">
              <Input
                type="url"
                aria-label="GitHub repository address"
                placeholder="https://github.com/owner/repo"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Public github.com repos only. Doth imports the whole repo, even if the link points to a folder.
              </p>
            </div>
          )}

          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={handleImport} disabled={!canSubmit}>
            {busy ? (
              <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Importing</>
            ) : done ? (
              <><Check className="mr-1.5 h-3.5 w-3.5" /> Imported</>
            ) : (
              "Import"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
