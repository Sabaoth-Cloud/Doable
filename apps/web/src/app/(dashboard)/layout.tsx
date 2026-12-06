"use client";

import { useState, useCallback } from "react";
import { AuthProvider } from "@/providers/auth-provider";
import { AuthGuard } from "@/components/auth-guard";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { Footer } from "@/components/dashboard/footer";
import { Menu } from "lucide-react";
import { DothLogo } from "@/components/brand/brand";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const closeSidebar = useCallback(() => setMobileSidebarOpen(false), []);

  return (
    <AuthProvider>
      <AuthGuard>
        <div className="flex h-screen overflow-hidden bg-background">
          {/* Mobile overlay */}
          {mobileSidebarOpen && (
            <div
              className="fixed inset-0 z-40 bg-foreground/45 lg:hidden"
              onClick={closeSidebar}
            />
          )}

          {/* Sidebar: always visible from lg, a slide-over sheet below */}
          <div
            className={`
              fixed inset-y-0 left-0 z-50 w-[264px] transform transition-transform duration-200 ease-in-out lg:relative lg:translate-x-0 lg:transition-none
              ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"}
            `}
          >
            <DashboardSidebar onNavigate={closeSidebar} />
          </div>

          {/* Main Content Area */}
          <div className="flex flex-1 flex-col overflow-y-auto">
            <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/95 px-2 backdrop-blur lg:hidden">
              <button
                onClick={() => setMobileSidebarOpen(true)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-foreground hover:bg-accent"
                aria-label="Open menu"
                aria-expanded={mobileSidebarOpen}
              >
                <Menu className="h-5 w-5" />
              </button>
              <a href="/dashboard" aria-label="Doth home" className="text-foreground"><DothLogo /></a>
            </header>
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </div>
      </AuthGuard>
    </AuthProvider>
  );
}
