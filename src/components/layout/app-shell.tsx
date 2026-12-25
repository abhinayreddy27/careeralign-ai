"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  FileText,
  Upload,
  LayoutGrid,
  FileSearch,
  Gauge,
  Sparkles,
  Code2,
  FileEdit,
  Mail,
  MessageSquare,
  Linkedin,
  Briefcase,
  FolderHeart,
  History,
  User,
  Settings,
  CreditCard,
  HelpCircle,
  ShieldAlert,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Menu,
  X,
  Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { createClient } from "@/lib/supabase/client";
import {
  clearAccountLocalData,
  getPreferences,
  getWorkspaceUserScope,
  setWorkspaceUserScope,
} from "@/lib/store/workspace-store";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Button } from "@/components/ui/button";
import { CommandSearch } from "./command-search";

const NAV_GROUPS = [
  {
    title: "Core",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Resume Builder", href: "/builder", icon: FileText },
      { label: "Word Editor", href: "/word-editor", icon: FileEdit },
      { label: "LaTeX Studio", href: "/latex-studio", icon: Code2 },
    ],
  },
  {
    title: "Manage & Templates",
    items: [
      { label: "Import Resume", href: "/import", icon: Upload },
      { label: "Template Gallery", href: "/templates", icon: LayoutGrid },
      { label: "Saved Resumes", href: "/saved-resumes", icon: FolderHeart },
      { label: "Version History", href: "/version-history", icon: History },
    ],
  },
  {
    title: "ATS & AI Optimization",
    items: [
      { label: "Smart Apply Studio", href: "/smart-apply", icon: Sparkles },
      { label: "JD Analyzer", href: "/jd-analyzer", icon: FileSearch },
      { label: "ATS Checker", href: "/ats-checker", icon: Gauge },
      { label: "AI Optimizer", href: "/ai-optimizer", icon: Sparkles },
    ],
  },
  {
    title: "Career Suite",
    items: [
      { label: "Master Profile", href: "/master-profile", icon: User },
      { label: "Career Toolkit", href: "/career-toolkit", icon: Compass },
      { label: "Portfolio Builder", href: "/portfolio", icon: LayoutGrid },
      { label: "Cover Letters", href: "/cover-letter", icon: Mail },
      { label: "Interview Prep", href: "/interview-prep", icon: MessageSquare },
      { label: "LinkedIn Optimizer", href: "/linkedin-optimizer", icon: Linkedin },
      { label: "Job Tracker", href: "/job-tracker", icon: Briefcase },
      { label: "Rejection Intelligence", href: "/rejection-intelligence", icon: ShieldAlert },
    ],
  },
  {
    title: "Account & System",
    items: [
      { label: "Profile", href: "/profile", icon: User },
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Pricing", href: "/pricing", icon: CreditCard },
      { label: "Help & Docs", href: "/help", icon: HelpCircle },
      { label: "Admin", href: "/admin", icon: ShieldAlert },
    ],
  },
];

export function AppShell({
  children,
  title,
  actions,
}: {
  children: React.ReactNode;
  title?: string;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const {
    ready,
    isAdmin,
    isSignedIn,
    workspaceEpoch,
    syncState,
    isOffline,
    pendingGuestDrafts,
    approveGuestMigration,
    dismissGuestMigration,
  } = useWorkspace();
  const mounted = useIsHydrated();

  const handleSignOut = async () => {
    const supabase = createClient();
    const scope = getWorkspaceUserScope();
    if (getPreferences().clearLocalOnLogout) {
      clearAccountLocalData(scope);
    }
    setWorkspaceUserScope(null);
    if (supabase) {
      await supabase.auth.signOut();
      router.push("/login");
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-3">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-semibold text-sm tracking-tight"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
            <Compass className="h-4 w-4" />
          </div>
          {!collapsed && <span>CareerAlign AI</span>}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex h-8 w-8"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-8 w-8"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-4" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                {group.title}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items
                .filter((item) => item.href !== "/admin" || isAdmin)
                .map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-foreground)]"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
                      collapsed && "justify-center px-2"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--background)] text-[var(--foreground)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-[var(--primary)] focus:px-3 focus:py-2 focus:text-xs focus:text-[var(--primary-foreground)]"
      >
        Skip to main content
      </a>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "no-print hidden lg:block shrink-0 border-r border-[var(--border)] bg-[var(--card)] transition-all duration-150",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {SidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden bg-black/50"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="w-64 bg-[var(--card)] border-r border-[var(--border)] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main content column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--card)]/95 backdrop-blur px-4 py-2">
          <div className="flex items-center gap-2 min-w-[140px]">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden h-8 w-8 shrink-0"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            {title && (
              <h1 className="text-base font-semibold truncate">{title}</h1>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            {mounted && (
              <span
                aria-live="polite"
                className={cn(
                  "hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-none",
                  isOffline || syncState === "saved_local"
                    ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
                    : syncState === "sync_failed" || syncState === "conflict_detected"
                      ? "border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
                      : syncState === "saving" || syncState === "sync_pending"
                        ? "border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200"
                        : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current shrink-0" aria-hidden="true" />
                {isOffline
                  ? "Offline · Saved locally"
                  : syncState === "saving"
                    ? "Saving..."
                    : syncState === "sync_failed"
                      ? "Sync failed"
                      : syncState === "conflict_detected"
                        ? "Conflict detected"
                        : syncState === "sync_pending"
                          ? "Sync pending"
                          : isSignedIn && syncState !== "saved_local"
                            ? "Saved to cloud"
                            : "Saved locally"}
              </span>
            )}
            <CommandSearch />
            {actions}
            {isSignedIn && (
              <Button variant="ghost" size="sm" className="whitespace-nowrap shrink-0" onClick={handleSignOut}>
                Sign out
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              aria-label="Toggle color theme"
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </div>
        </header>

        <main key={workspaceEpoch} id="main-content" tabIndex={-1} className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto focus:outline-none">
          {pendingGuestDrafts > 0 && (
            <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/40 px-3 py-2 text-xs">
              <span>
                Found {pendingGuestDrafts} local guest resume draft(s). Import them into your
                authenticated account?
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={approveGuestMigration}>
                  Import Guest Drafts
                </Button>
                <Button size="sm" variant="ghost" onClick={dismissGuestMigration}>
                  Keep Separate
                </Button>
              </div>
            </div>
          )}
          {ready ? children : <div className="p-6 text-sm text-[var(--muted-foreground)]">Resolving account session...</div>}
        </main>
      </div>
    </div>
  );
}
