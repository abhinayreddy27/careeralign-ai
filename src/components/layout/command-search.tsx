"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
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
  Search,
} from "lucide-react";

const COMMAND_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, group: "Workspace" },
  { label: "Resume Builder (Visual)", href: "/builder", icon: FileText, group: "Editors" },
  { label: "Word-Style Editor", href: "/word-editor", icon: FileEdit, group: "Editors" },
  { label: "LaTeX Studio", href: "/latex-studio", icon: Code2, group: "Editors" },
  { label: "Import Resume", href: "/import", icon: Upload, group: "Resumes" },
  { label: "Template Gallery", href: "/templates", icon: LayoutGrid, group: "Resumes" },
  { label: "Saved Resumes", href: "/saved-resumes", icon: FolderHeart, group: "Resumes" },
  { label: "Version History", href: "/version-history", icon: History, group: "Resumes" },
  { label: "Smart Apply Studio", href: "/smart-apply", icon: Sparkles, group: "Analysis & AI" },
  { label: "Job Description Analyzer", href: "/jd-analyzer", icon: FileSearch, group: "Analysis & AI" },
  { label: "ATS Checker", href: "/ats-checker", icon: Gauge, group: "Analysis & AI" },
  { label: "AI Resume Optimizer", href: "/ai-optimizer", icon: Sparkles, group: "Analysis & AI" },
  { label: "Master Candidate Profile", href: "/master-profile", icon: User, group: "Career Tools" },
  { label: "Career Toolkit", href: "/career-toolkit", icon: Sparkles, group: "Career Tools" },
  { label: "Portfolio Builder", href: "/portfolio", icon: LayoutGrid, group: "Career Tools" },
  { label: "Cover Letter Generator", href: "/cover-letter", icon: Mail, group: "Career Tools" },
  { label: "Interview Preparation", href: "/interview-prep", icon: MessageSquare, group: "Career Tools" },
  { label: "LinkedIn Optimizer", href: "/linkedin-optimizer", icon: Linkedin, group: "Career Tools" },
  { label: "Job Application Tracker", href: "/job-tracker", icon: Briefcase, group: "Career Tools" },
  { label: "Rejection Intelligence", href: "/rejection-intelligence", icon: ShieldAlert, group: "Career Tools" },
  { label: "Profile", href: "/profile", icon: User, group: "Account" },
  { label: "Settings", href: "/settings", icon: Settings, group: "Account" },
  { label: "Pricing", href: "/pricing", icon: CreditCard, group: "Account" },
  { label: "Help & Documentation", href: "/help", icon: HelpCircle, group: "Account" },
  { label: "Admin Dashboard", href: "/admin", icon: ShieldAlert, group: "Admin" },
];

export function CommandSearch() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-full max-w-xs items-center justify-between rounded-md border border-[var(--border)] bg-[var(--background)] px-3 text-sm text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition-colors cursor-pointer"
        aria-label="Open command search"
      >
        <span className="flex items-center gap-2">
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline">Search tools & pages...</span>
          <span className="sm:hidden">Search...</span>
        </span>
        <kbd className="hidden sm:inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--muted)] px-1.5 py-0.5 text-[10px] font-mono">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-20 px-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Command className="w-full">
              <div className="flex items-center border-b border-[var(--border)] px-3">
                <Search className="mr-2 h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
                <Command.Input
                  autoFocus
                  placeholder="Type a page or tool name..."
                  className="flex h-11 w-full bg-transparent py-3 text-sm outline-none placeholder:text-[var(--muted-foreground)]"
                />
              </div>
              <Command.List className="max-h-80 overflow-y-auto p-2">
                <Command.Empty className="py-6 text-center text-sm text-[var(--muted-foreground)]">
                  No matching pages found.
                </Command.Empty>
                {["Workspace", "Editors", "Resumes", "Analysis & AI", "Career Tools", "Account", "Admin"].map(
                  (group) => {
                    const items = COMMAND_ITEMS.filter((i) => i.group === group);
                    return (
                      <Command.Group
                        key={group}
                        heading={group}
                        className="px-2 py-1.5 text-xs font-medium text-[var(--muted-foreground)]"
                      >
                        {items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Command.Item
                              key={item.href}
                              value={`${item.label} ${item.group}`}
                              onSelect={() => navigate(item.href)}
                              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-[var(--foreground)] aria-selected:bg-[var(--accent)] aria-selected:text-[var(--accent-foreground)]"
                            >
                              <Icon className="h-4 w-4 shrink-0" />
                              <span>{item.label}</span>
                            </Command.Item>
                          );
                        })}
                      </Command.Group>
                    );
                  }
                )}
              </Command.List>
            </Command>
          </div>
        </div>
      )}
    </>
  );
}
