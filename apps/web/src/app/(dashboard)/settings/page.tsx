"use client";

import { useState, useMemo, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { apiFetch, ApiError } from "@/lib/api";
import { getPasswordStrength } from "./settings-helpers";
import {
  ProfileSection,
  SecuritySection,
  AppearanceSection,
  DangerZoneSection,
  DeleteAccountDialog,
} from "./settings-sections";

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout, refreshUser } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [theme, setTheme] = useState<"dark" | "light" | "system">(() => {
    if (typeof window === "undefined") return "dark";
    const stored = localStorage.getItem("doable_theme") as "dark" | "light" | "system" | null;
    return stored ?? "system";
  });

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const newPasswordStrength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);

  const initials = (user?.displayName ?? "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccess(false);
    setProfileError(null);
    try {
      await apiFetch("/auth/me", { method: "PATCH", body: JSON.stringify({ displayName }) });
      // Pull the saved value back into the auth context so the profile card
      // and dashboard user chip reflect the new name without a page reload.
      await refreshUser();
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to save profile:", err);
      setProfileError(err instanceof ApiError ? err.message : "Couldn't save your profile. Try again.");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);
    if (newPassword !== confirmPassword) { setPasswordError("Passwords do not match."); return; }
    if (newPasswordStrength.score < 2) {
      setPasswordError("Use at least 8 characters, with upper and lower case letters and a number.");
      return;
    }
    setPasswordSaving(true);
    try {
      await apiFetch("/auth/change-password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });
      setPasswordSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err) {
      setPasswordError(err instanceof ApiError && err.status < 500 && err.status !== 404 ? err.message : "Couldn't change your password. Try again later.");
    } finally {
      setPasswordSaving(false);
    }
  }

  function handleThemeChange(newTheme: "dark" | "light" | "system") {
    setTheme(newTheme);
    localStorage.setItem("doable_theme", newTheme);
    const root = document.documentElement;
    const resolved =
      newTheme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : newTheme;
    root.classList.remove("dark", "light");
    root.classList.add(resolved);
    root.style.colorScheme = resolved;
  }

  // Sign out only after the server confirms: signing out on failure would tell the user their data is
  // gone when it is not.
  async function handleDeleteAccount() {
    if (!user?.email || deleteConfirmation.trim() !== user.email) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await apiFetch("/auth/delete-account", { method: "DELETE" });
    } catch {
      setDeleteError("We couldn't delete your account. Nothing was removed. Try again later.");
      setIsDeleting(false);
      return;
    }
    await logout();
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your profile, sign-in and how Doth looks.</p>
      </div>

      <div className="space-y-6">
        <ProfileSection user={user} displayName={displayName} setDisplayName={setDisplayName} initials={initials} profileSaving={profileSaving} profileSuccess={profileSuccess} profileError={profileError} onSave={handleProfileSave} />
        <SecuritySection currentPassword={currentPassword} newPassword={newPassword} confirmPassword={confirmPassword} showCurrentPassword={showCurrentPassword} showNewPassword={showNewPassword} passwordSaving={passwordSaving} passwordSuccess={passwordSuccess} passwordError={passwordError} newPasswordStrength={newPasswordStrength} setCurrentPassword={setCurrentPassword} setNewPassword={setNewPassword} setConfirmPassword={setConfirmPassword} setShowCurrentPassword={setShowCurrentPassword} setShowNewPassword={setShowNewPassword} onPasswordChange={handlePasswordChange} />

        <AppearanceSection theme={theme} onThemeChange={handleThemeChange} />
        <DangerZoneSection onShowDeleteDialog={() => setShowDeleteDialog(true)} />
      </div>

      <DeleteAccountDialog open={showDeleteDialog} onOpenChange={(open) => { setShowDeleteDialog(open); if (!open) setDeleteError(null); }} deleteConfirmation={deleteConfirmation} setDeleteConfirmation={setDeleteConfirmation} isDeleting={isDeleting} deleteError={deleteError} email={user?.email ?? ""} onDelete={handleDeleteAccount} />
    </div>
  );
}
