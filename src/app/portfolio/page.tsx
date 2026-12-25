"use client";

import * as React from "react";
import { Download, Globe, Printer } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveResume, type StoredResume } from "@/lib/store/workspace-store";
import { generateHtmlDocument } from "@/lib/export/text-exporters";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";

export default function PortfolioBuilderPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Portfolio Builder">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading portfolio...</div>
      </AppShell>
    );
  }
  return <PortfolioContent />;
}

function PortfolioContent() {
  const [resume] = React.useState<StoredResume>(() => getActiveResume());
  const [themeVariant, setThemeVariant] = React.useState<"navy" | "editorial" | "developer">("navy");

  const p = resume.data.personalInfo;
  const projects = [...resume.data.personalProjects, ...resume.data.academicProjects];

  const handleDownloadHtml = () => {
    const html = generateHtmlDocument(resume.data);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `portfolio-${themeVariant}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Portfolio Builder"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select
            className="h-8 w-40 text-xs"
            value={themeVariant}
            onChange={(e) => setThemeVariant(e.target.value as "navy" | "editorial" | "developer")}
            aria-label="Select portfolio theme"
          >
            <option value="navy">Theme: Minimal Navy</option>
            <option value="editorial">Theme: Slate Editorial</option>
            <option value="developer">Theme: Dark Developer</option>
          </Select>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print
          </Button>
          <Button size="sm" onClick={handleDownloadHtml}>
            <Download className="h-4 w-4" /> Export Static HTML
          </Button>
        </div>
      }
    >
      <div className="space-y-6 max-w-4xl">
        <div className="no-print rounded-md border border-[var(--border)] bg-[var(--secondary)] px-3 py-2 text-xs text-[var(--muted-foreground)]">
          Privacy Notice: Your portfolio is private and generated locally. Exporting static HTML
          never publishes your personal details online automatically.
        </div>
        <Card
          className={
            themeVariant === "developer"
              ? "bg-slate-950 text-slate-100 border-slate-800"
              : themeVariant === "editorial"
                ? "border-slate-300 dark:border-slate-700"
                : "border-blue-200 dark:border-blue-900"
          }
        >
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl">{p.fullName || "Your Name"}</CardTitle>
                <p className="text-sm text-[var(--muted-foreground)] mt-1">
                  {p.headline || "Software Engineer"} • {p.location}
                </p>
              </div>
              <Badge variant="outline" className="flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" /> Static Portfolio Preview
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {(resume.data.summary || resume.data.objective) && (
              <p className="text-sm leading-relaxed">
                {resume.data.summary || resume.data.objective}
              </p>
            )}

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider mb-3">
                Featured Projects ({projects.length})
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {projects.map((proj) => (
                  <Card key={proj.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">{proj.title}</CardTitle>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {proj.techStack.map((t) => (
                          <Badge key={t} variant="secondary">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </CardHeader>
                    <CardContent className="text-xs text-[var(--muted-foreground)] space-y-1">
                      {proj.bullets.map((b, i) => (
                        <p key={i}>• {b}</p>
                      ))}
                      {proj.repoUrl && (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--primary)] hover:underline block pt-1"
                        >
                          {proj.repoUrl}
                        </a>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
