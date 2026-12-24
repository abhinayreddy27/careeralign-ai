"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { ArrowRight, Compass, Menu, Moon, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { cn } from "@/lib/utils";

const MOBILE_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Templates", href: "/templates" },
  { label: "Resume Builder", href: "/builder" },
  { label: "ATS Checker", href: "/ats-checker" },
  { label: "LaTeX Studio", href: "/latex-studio" },
  { label: "Help", href: "/help" },
  { label: "Sign In", href: "/login" },
];

const DESKTOP_NAV_LINKS = [
  { label: "Templates", href: "/templates" },
  { label: "Resume Builder", href: "/builder" },
  { label: "ATS Checker", href: "/ats-checker" },
  { label: "LaTeX Studio", href: "/latex-studio" },
  { label: "Help", href: "/help" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const hydrated = useIsHydrated();
  const [openForPathname, setOpenForPathname] = React.useState<string | null>(null);
  const mobileOpen = openForPathname === pathname;
  const toggleBtnRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenForPathname(null);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-base shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded-md px-1"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
            <Compass className="h-4 w-4" aria-hidden="true" />
          </div>
          <span>CareerAlign AI</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 text-sm font-medium text-[var(--muted-foreground)]">
          {DESKTOP_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "transition-colors hover:text-[var(--foreground)] whitespace-nowrap",
                pathname === item.href && "text-[var(--foreground)] font-semibold"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          {hydrated && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          )}
          <Link href="/login">
            <Button variant="ghost" size="sm">
              Sign In
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button size="sm">
              Open Workspace <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          {hydrated && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          )}
          <Button
            ref={toggleBtnRef}
            type="button"
            variant="outline"
            size="icon"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setOpenForPathname((prev) => (prev === pathname ? null : pathname))}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--border)] bg-[var(--background)] px-4 py-3 space-y-1"
        >
          {MOBILE_NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpenForPathname(null)}
              className={cn(
                "block rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                pathname === item.href
                  ? "bg-[var(--accent)] text-[var(--accent-foreground)] font-semibold"
                  : "text-[var(--foreground)] hover:bg-[var(--accent)]/60"
              )}
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[var(--border)]">
            <Link href="/dashboard" onClick={() => setOpenForPathname(null)} className="block">
              <Button className="w-full" size="sm">
                Open Workspace <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
