"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import {
  apiListWorkspaces,
  apiListProjects,
  apiListStarredProjects,
  apiFetch,
  type ApiWorkspace,
  type ApiProject,
} from "@/lib/api";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Bot, Home, Search, FolderOpen, FolderPlus, Star, UserCircle, Users,
  Settings, LogOut, CreditCard, Check,
  ChevronsUpDown, Plus, Loader2, Shield, Compass, LayoutTemplate, Store, BarChart3, Signpost, LifeBuoy,
} from "lucide-react";
import type { Folder } from "@doable/shared";

// Re-export cross-component event system for backward compatibility
export { DASHBOARD_EVENTS, PROJECT_DRAG_TYPE, emitDashboardEvent } from "./sidebar-events";
export type { DashboardFilter } from "./sidebar-events";

import { DASHBOARD_EVENTS, NEW_APP_KEY, PROJECT_DRAG_TYPE, emitDashboardEvent, type DashboardFilter } from "./sidebar-events";
import { DothLogo } from "@/components/brand/brand";
import { NavItem, GitHubIcon, SectionHeader, FolderNode, buildFolderTree } from "./sidebar-components";

// ---- Main Sidebar Component ----
export function DashboardSidebar({ onNavigate }: { onNavigate?: () => void } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const [workspaces, setWorkspaces] = useState<ApiWorkspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [starredProjects, setStarredProjects] = useState<ApiProject[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [totalProjects, setTotalProjects] = useState(0);

  const [activeFilter, setActiveFilter] = useState<DashboardFilter>("all");
  const [allProjectsDragOver, setAllProjectsDragOver] = useState(false);
  const [activeFolder, setActiveFolder] = useState<string | null>(null);

  const [createWsOpen, setCreateWsOpen] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [wsSubmitting, setWsSubmitting] = useState(false);
  const [wsError, setWsError] = useState<string | null>(null);

  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [renamingFolder, setRenamingFolder] = useState<Folder | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deletingFolder, setDeletingFolder] = useState<Folder | null>(null);
  const [folderSubmitting, setFolderSubmitting] = useState(false);
  const onDashboard = pathname === "/dashboard";
  const [modKey, setModKey] = useState("Ctrl");
  useEffect(() => { if (/Mac|iPhone|iPad/.test(navigator.platform)) setModKey("Cmd"); }, []);

  // Refresh only workspace credits (lightweight — avoids full project reload)
  const refreshCredits = useCallback(async () => {
    try {
      const wsRes = await apiListWorkspaces();
      setWorkspaces(wsRes.data);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const persisted = localStorage.getItem("doth_active_workspace_id");
        // Fetch workspaces first to validate the persisted ID belongs to this user
        const wsRes = await apiListWorkspaces();
        if (cancelled) return;
        setWorkspaces(wsRes.data);
        const found = wsRes.data.find((w) => w.id === persisted);
        const validWsId = found ? found.id : wsRes.data[0]?.id ?? undefined;
        if (wsRes.data.length > 0) {
          setActiveWorkspaceId(validWsId!);
          if (!found && validWsId) localStorage.setItem("doth_active_workspace_id", validWsId);
        }
        // Only the total is shown, so one row is enough.
        const projRes = await apiListProjects({ pageSize: 1, workspaceId: validWsId });
        if (cancelled) return;
        setTotalProjects(projRes.pagination.total);
        try { const starRes = await apiListStarredProjects(); if (!cancelled) setStarredProjects(starRes.data); } catch {}
      } catch (err) { console.error("Sidebar: failed to load data:", err); }
    }
    loadData();
    return () => { cancelled = true; };
  }, []);

  // Refresh credits when tab/window regains focus (user returns from editor)
  useEffect(() => {
    const onFocus = () => { refreshCredits(); };
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshCredits();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshCredits]);

  // Periodic credit refresh every 30 seconds while sidebar is mounted
  useEffect(() => {
    const interval = setInterval(refreshCredits, 30_000);
    return () => clearInterval(interval);
  }, [refreshCredits]);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    apiFetch<{ data: Folder[] }>(`/folders?workspaceId=${activeWorkspaceId}`).then(({ data }) => setFolders(data)).catch(() => setFolders([]));
  }, [activeWorkspaceId]);

  useEffect(() => {
    const handleProjectsChanged = () => {
      const wsId = localStorage.getItem("doth_active_workspace_id") ?? undefined;
      apiListProjects({ pageSize: 1, workspaceId: wsId }).then((res) => setTotalProjects(res.pagination.total)).catch(() => {});
      apiListStarredProjects().then((res) => setStarredProjects(res.data)).catch(() => {});
    };
    const handleFoldersChanged = () => {
      if (!activeWorkspaceId) return;
      apiFetch<{ data: Folder[] }>(`/folders?workspaceId=${activeWorkspaceId}`).then(({ data }) => setFolders(data)).catch(() => {});
    };
    window.addEventListener(DASHBOARD_EVENTS.PROJECTS_CHANGED, handleProjectsChanged);
    window.addEventListener(DASHBOARD_EVENTS.FOLDERS_CHANGED, handleFoldersChanged);
    return () => { window.removeEventListener(DASHBOARD_EVENTS.PROJECTS_CHANGED, handleProjectsChanged); window.removeEventListener(DASHBOARD_EVENTS.FOLDERS_CHANGED, handleFoldersChanged); };
  }, [activeWorkspaceId]);

  const handleFilterClick = (filter: DashboardFilter) => {
    setActiveFilter(filter); setActiveFolder(null);
    emitDashboardEvent(DASHBOARD_EVENTS.NAVIGATE_FILTER, filter);
    if (pathname !== "/dashboard") router.push("/dashboard");
    onNavigate?.();
  };

  const handleFolderSelect = (folderId: string) => {
    setActiveFolder(folderId); setActiveFilter("all");
    emitDashboardEvent(DASHBOARD_EVENTS.NAVIGATE_FOLDER, folderId);
    if (pathname !== "/dashboard") router.push("/dashboard");
    onNavigate?.();
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim() || !activeWorkspaceId || folderSubmitting) return;
    setFolderSubmitting(true);
    try {
      await apiFetch("/folders", { method: "POST", body: JSON.stringify({ name: newFolderName.trim(), workspaceId: activeWorkspaceId }) });
      setNewFolderName(""); setCreateFolderOpen(false);
      emitDashboardEvent(DASHBOARD_EVENTS.FOLDERS_CHANGED);
      const { data } = await apiFetch<{ data: Folder[] }>(`/folders?workspaceId=${activeWorkspaceId}`);
      setFolders(data);
    } catch (err) { console.error("Failed to create folder:", err); }
    finally { setFolderSubmitting(false); }
  };

  const handleRenameFolder = async () => {
    if (!renamingFolder || !renameValue.trim() || folderSubmitting) return;
    setFolderSubmitting(true);
    try {
      await apiFetch(`/folders/${renamingFolder.id}`, { method: "PATCH", body: JSON.stringify({ name: renameValue.trim() }) });
      setRenamingFolder(null); setRenameValue("");
      emitDashboardEvent(DASHBOARD_EVENTS.FOLDERS_CHANGED);
      if (activeWorkspaceId) { const { data } = await apiFetch<{ data: Folder[] }>(`/folders?workspaceId=${activeWorkspaceId}`); setFolders(data); }
    } catch (err) { console.error("Failed to rename folder:", err); }
    finally { setFolderSubmitting(false); }
  };

  const handleDeleteFolder = async () => {
    if (!deletingFolder || folderSubmitting) return;
    setFolderSubmitting(true);
    try {
      await apiFetch(`/folders/${deletingFolder.id}`, { method: "DELETE" });
      setDeletingFolder(null);
      if (activeFolder === deletingFolder.id) { setActiveFolder(null); handleFilterClick("all"); }
      emitDashboardEvent(DASHBOARD_EVENTS.FOLDERS_CHANGED);
      if (activeWorkspaceId) { const { data } = await apiFetch<{ data: Folder[] }>(`/folders?workspaceId=${activeWorkspaceId}`); setFolders(data); }
    } catch (err) { console.error("Failed to delete folder:", err); }
    finally { setFolderSubmitting(false); }
  };

  // "New app" opens the create dialog on the dashboard; from other pages it carries the request there.
  const handleNewApp = () => {
    if (pathname === "/dashboard") emitDashboardEvent(DASHBOARD_EVENTS.NEW_APP);
    else { sessionStorage.setItem(NEW_APP_KEY, "1"); router.push("/dashboard"); }
    onNavigate?.();
  };

  const handleSwitchWorkspace = (id: string) => { setActiveWorkspaceId(id); localStorage.setItem("doth_active_workspace_id", id); emitDashboardEvent(DASHBOARD_EVENTS.WORKSPACE_CHANGED, id); };

  const handleCreateWorkspace = async () => {
    if (!newWsName.trim() || wsSubmitting) return;
    setWsSubmitting(true); setWsError(null);
    try {
      const slug = newWsName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
      const res = await apiFetch<{ data: ApiWorkspace }>("/workspaces", { method: "POST", body: JSON.stringify({ name: newWsName.trim(), slug }) });
      setWorkspaces((prev) => [...prev, res.data]);
      setActiveWorkspaceId(res.data.id);
      localStorage.setItem("doth_active_workspace_id", res.data.id);
      setNewWsName(""); setCreateWsOpen(false);
    } catch (err) { setWsError(err instanceof Error ? err.message : "Couldn't create workspace"); }
    finally { setWsSubmitting(false); }
  };

  const displayName = user?.displayName ?? "User";
  const initials = displayName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? null;
  const workspaceName = activeWorkspace?.name ?? `${displayName}'s workspace`;
  const workspacePlan = activeWorkspace?.plan ?? "free";
  const canChangePlan = activeWorkspace?.userRole === "owner" || activeWorkspace?.userRole === "admin";
  const memberCount = (activeWorkspace as ApiWorkspace)?.memberCount ?? 1;
  const credits = (activeWorkspace as ApiWorkspace)?.credits;
  const planDefault = workspacePlan === "free" ? 5 : workspacePlan === "pro" ? 50 : 200;
  const dailyTotal = credits?.dailyTotal ?? planDefault;
  const creditsRemaining = Math.max(0, credits?.dailyRemaining ?? planDefault);
  const creditsUsed = dailyTotal - creditsRemaining;
  const isUnlimited = dailyTotal >= 2_000_000_000;
  const creditsUsedPercent = isUnlimited ? 0 : dailyTotal > 0 ? (creditsUsed / dailyTotal) * 100 : 0;
  const creditsLow = !isUnlimited && creditsUsedPercent >= 80;
  // Per-workspace admin override (set via /admin/plans → max_projects_override)
  // takes precedence over the plan-tier default. Without this the sidebar
  // shows a stale "X / 3 (limit)" for any Free workspace that's been bumped
  // for testing or VIP usage, even though the API correctly allows the
  // higher count on create.
  const planMaxProjects = workspacePlan === "free" ? 3 : workspacePlan === "pro" ? 25 : workspacePlan === "business" ? 100 : Infinity;
  const override = (activeWorkspace as ApiWorkspace)?.max_projects_override;
  const maxProjects = typeof override === "number" && override > 0 ? override : planMaxProjects;
  const projectsAtLimit = maxProjects !== Infinity && totalProjects >= maxProjects;
  const folderTree = buildFolderTree(folders);

  return (
    <>
      <aside className="flex h-full w-[264px] shrink-0 flex-col border-r border-border bg-card">
        <a href="/dashboard" aria-label="Doth home" className="flex items-center px-5 pb-4 pt-5 text-foreground">
          <DothLogo />
        </a>

        <div className="px-3 pb-2">
          <DropdownMenu>
            <DropdownMenuTrigger data-tour="workspace" className="flex w-full items-center gap-2.5 rounded-lg border border-border px-2.5 py-2 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-primary-foreground">{workspaceName.charAt(0).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">{workspaceName}</span>
                <span className="block text-xs text-muted-foreground first-letter:uppercase">{workspacePlan} plan{memberCount > 1 ? `, ${memberCount} members` : ""}</span>
              </span>
              <ChevronsUpDown aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="text-muted-foreground">Workspaces</DropdownMenuLabel>
              {workspaces.map((ws) => (
                <DropdownMenuItem key={ws.id} className="focus:bg-accent focus:text-accent-foreground" onClick={() => handleSwitchWorkspace(ws.id)}>
                  <div className="flex h-5 w-5 items-center justify-center rounded bg-muted text-xs font-semibold text-foreground">{ws.name.charAt(0).toUpperCase()}</div>
                  <span className="ml-2 flex-1 truncate">{ws.name}</span>
                  {ws.id === activeWorkspaceId && <Check className="ml-auto h-3.5 w-3.5 text-foreground" />}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="focus:bg-accent focus:text-accent-foreground" onClick={() => setCreateWsOpen(true)}><Plus className="mr-2 h-4 w-4" />Create workspace</DropdownMenuItem>
              <DropdownMenuItem className="focus:bg-accent focus:text-accent-foreground" onClick={() => router.push("/workspace-settings")}><Settings className="mr-2 h-4 w-4" />Workspace settings</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            onClick={handleNewApp}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Plus aria-hidden className="h-4 w-4" />
            New app
          </button>
        </div>

        <nav aria-label="Dashboard" className="flex-1 overflow-y-auto px-2 pb-3">
          <SectionHeader label="Build" />
          <div className="space-y-0.5">
            <NavItem icon={Home} label="Home" active={onDashboard && activeFilter === "all" && !activeFolder} onClick={() => handleFilterClick("all")} />
            <NavItem icon={Search} label="Search" shortcut={`${modKey} K`} onClick={() => emitDashboardEvent(DASHBOARD_EVENTS.SEARCH_FOCUS)} />
            <NavItem icon={LayoutTemplate} label="Templates" active={pathname === "/dashboard/templates"} onClick={() => { router.push("/dashboard/templates"); onNavigate?.(); }} />
            <NavItem icon={GitHubIcon} label="Import from GitHub" onClick={() => emitDashboardEvent(DASHBOARD_EVENTS.IMPORT_GITHUB)} />
          </div>

          <SectionHeader label="Apps" />
          <div className="space-y-0.5">
            <div
              onDragOver={(e) => { if (e.dataTransfer.types.includes(PROJECT_DRAG_TYPE)) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setAllProjectsDragOver(true); } }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setAllProjectsDragOver(false); }}
              onDrop={(e) => { e.preventDefault(); setAllProjectsDragOver(false); const pid = e.dataTransfer.getData(PROJECT_DRAG_TYPE); if (pid) emitDashboardEvent(DASHBOARD_EVENTS.MOVE_PROJECT_TO_FOLDER, { projectId: pid, folderId: null }); }}
              className={allProjectsDragOver ? "rounded-lg bg-accent ring-1 ring-ring" : ""}
            >
              <NavItem icon={FolderOpen} label="All apps" active={onDashboard && activeFilter === "all" && !activeFolder} onClick={() => handleFilterClick("all")} count={totalProjects} />
            </div>
            <NavItem icon={Star} label="Starred" active={onDashboard && activeFilter === "starred"} onClick={() => handleFilterClick("starred")} count={starredProjects.length} />
            <NavItem icon={UserCircle} label="Created by me" active={onDashboard && activeFilter === "created-by-me"} onClick={() => handleFilterClick("created-by-me")} />
            <NavItem icon={Users} label="Shared with me" active={onDashboard && activeFilter === "shared"} onClick={() => handleFilterClick("shared")} />
          </div>

          <SectionHeader
            label="Folders"
            action={<button onClick={() => setCreateFolderOpen(true)} aria-label="Create folder" className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"><FolderPlus className="h-3.5 w-3.5" /></button>}
          />
          <div className="space-y-0.5">
            {folderTree.length === 0 && <p className="px-3 py-1.5 text-xs text-muted-foreground">No folders yet</p>}
            {folderTree.map((folder) => (
              <FolderNode key={folder.id} folder={folder} activeFolder={activeFolder} onSelect={handleFolderSelect} onRename={(f) => { setRenamingFolder(f); setRenameValue(f.name); }} onDelete={(f) => setDeletingFolder(f)} />
            ))}
          </div>

          <SectionHeader label="Explore" />
          <div className="space-y-0.5">
            <NavItem icon={Compass} label="Discover" active={pathname === "/discover"} onClick={() => { router.push("/discover"); onNavigate?.(); }} />
            <NavItem icon={Store} label="Marketplace" active={pathname.startsWith("/marketplace")} onClick={() => { router.push("/marketplace"); onNavigate?.(); }} />
          </div>
        </nav>

        <div data-tour="account" className="space-y-2 border-t border-border p-3">
          <NavItem icon={LifeBuoy} label="Help" active={pathname.startsWith("/help")} onClick={() => { router.push("/help"); onNavigate?.(); }} />
          <div className="rounded-lg border border-border p-3">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">Credits left today</span>
              <span className="tabular-nums text-muted-foreground">{isUnlimited ? "Unlimited" : `${creditsRemaining} of ${dailyTotal}`}</span>
            </div>
            {!isUnlimited && (
              <div role="meter" aria-label="Credits left today" aria-valuemin={0} aria-valuemax={dailyTotal} aria-valuenow={creditsRemaining} className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div className={`h-full rounded-full transition-[width] ${creditsLow ? "bg-destructive" : "bg-primary"}`} style={{ width: `${Math.max(0, 100 - creditsUsedPercent)}%` }} />
              </div>
            )}
            {/* Shown only after workspaces load: before then the plan default would flash instead of the
                workspace's own project limit. */}
            {activeWorkspace && maxProjects !== Infinity && (
              <p className={`mt-2 text-xs tabular-nums ${projectsAtLimit ? "text-destructive" : "text-muted-foreground"}`}>
                {totalProjects} of {maxProjects} apps{projectsAtLimit ? ", at your plan's limit" : ""}
              </p>
            )}
            <button onClick={() => { router.push("/billing"); onNavigate?.(); }} className="mt-2 text-xs font-semibold text-foreground underline-offset-2 hover:underline">
              {workspacePlan === "free" && canChangePlan ? "Upgrade plan" : "Add credits"}
            </button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <Avatar className="h-8 w-8"><AvatarFallback className="bg-muted text-xs font-semibold text-foreground">{initials}</AvatarFallback></Avatar>
              <div className="min-w-0 flex-1 text-left"><p className="truncate text-sm font-medium text-foreground">{displayName}</p>{user?.email && <p className="truncate text-xs text-muted-foreground">{user.email}</p>}</div>
              <ChevronsUpDown aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem className="focus:bg-accent focus:text-accent-foreground" onClick={() => router.push("/settings")}><Settings className="mr-2 h-4 w-4" />Settings</DropdownMenuItem>
              <DropdownMenuItem className="focus:bg-accent focus:text-accent-foreground" onClick={() => router.push("/ai-settings")}><Bot className="mr-2 h-4 w-4" />AI Settings</DropdownMenuItem>
              <DropdownMenuItem className="focus:bg-accent focus:text-accent-foreground" onClick={() => { if (user) void import("./tour").then((t) => { if (pathname === "/dashboard") t.startDashboardTour(user.id); else { t.requestTourReplay(); router.push("/dashboard"); } }); onNavigate?.(); }}><Signpost className="mr-2 h-4 w-4" />Take the tour</DropdownMenuItem>
              <DropdownMenuItem className="focus:bg-accent focus:text-accent-foreground" onClick={() => router.push("/usage")}><BarChart3 className="mr-2 h-4 w-4" />Usage</DropdownMenuItem>
              <DropdownMenuItem className="focus:bg-accent focus:text-accent-foreground" onClick={() => router.push("/billing")}><CreditCard className="mr-2 h-4 w-4" />Billing</DropdownMenuItem>
              {user?.isPlatformAdmin && <DropdownMenuItem className="text-warning font-bold dark:font-normal focus:bg-warning/10 focus:text-warning" onClick={() => router.push("/admin")}><Shield className="mr-2 h-4 w-4" />System Admin</DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={async () => { await logout(); router.push("/"); }}><LogOut className="mr-2 h-4 w-4" />Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Create Workspace */}
      <Dialog open={createWsOpen} onOpenChange={(open) => { setCreateWsOpen(open); if (!open) { setNewWsName(""); setWsError(null); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Create workspace</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><label className="mb-1 block text-sm font-medium text-foreground">Name</label><Input placeholder="My Team" value={newWsName} onChange={(e) => setNewWsName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleCreateWorkspace()} autoFocus /></div>
            {wsError && <p className="text-xs text-danger">{wsError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateWsOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateWorkspace} disabled={wsSubmitting || !newWsName.trim()} className="bg-primary text-primary-foreground hover:opacity-90">{wsSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Folder */}
      <Dialog open={createFolderOpen} onOpenChange={setCreateFolderOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Create folder</DialogTitle></DialogHeader>
          <div><Input placeholder="Folder name" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleCreateFolder()} autoFocus /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateFolderOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateFolder} disabled={folderSubmitting || !newFolderName.trim()} className="bg-primary text-primary-foreground hover:opacity-90">{folderSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Folder */}
      <Dialog open={!!renamingFolder} onOpenChange={(open) => !open && setRenamingFolder(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Rename folder</DialogTitle></DialogHeader>
          <div><Input placeholder="Folder name" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleRenameFolder()} autoFocus /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenamingFolder(null)}>Cancel</Button>
            <Button onClick={handleRenameFolder} disabled={folderSubmitting || !renameValue.trim()} className="bg-primary text-primary-foreground hover:opacity-90">{folderSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Rename</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Folder */}
      <Dialog open={!!deletingFolder} onOpenChange={(open) => !open && setDeletingFolder(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Delete folder</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure you want to delete &ldquo;{deletingFolder?.name}&rdquo;? Projects inside this folder will be moved to the root level.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingFolder(null)}>Cancel</Button>
            <Button onClick={handleDeleteFolder} disabled={folderSubmitting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{folderSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
