"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Expand, ExternalLink, X } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ResumePreview } from "@/components/resume/resume-preview";
import {
  SAMPLE_EXPERIENCED_RESUME,
  SAMPLE_FRESHER_RESUME,
} from "@/lib/schema/resume";
import { RESUME_TEMPLATES, type ResumeTemplateMeta } from "@/lib/templates/registry";
import { getActiveResume, saveResume } from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";

function getSampleDataForTemplate(tplId: string) {
  const isFresher = [
    "jakes-fresher",
    "indian-fresher",
    "internship",
    "biodata-format",
  ].includes(tplId);
  const base = isFresher ? SAMPLE_FRESHER_RESUME : SAMPLE_EXPERIENCED_RESUME;
  if (tplId === "international-cv") {
    return {
      ...base,
      formatting: { ...base.formatting, paperSize: "a4" as const },
    };
  }
  return base;
}

export default function TemplatesGalleryPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Resume Template Gallery">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">
          Loading 18 resume templates...
        </div>
      </AppShell>
    );
  }
  return <TemplatesGalleryContent />;
}

function TemplatesGalleryContent() {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("All");
  const [activeTemplateId, setActiveTemplateId] = React.useState(
    () => getActiveResume().templateId
  );
  const [previewTpl, setPreviewTpl] = React.useState<ResumeTemplateMeta | null>(
    null
  );
  const [previewPaper, setPreviewPaper] = React.useState<"letter" | "a4">("letter");

  const billingEnabled = process.env.NEXT_PUBLIC_BILLING_ENABLED === "true";

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewTpl(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const categories = [
    "All",
    ...Array.from(new Set(RESUME_TEMPLATES.map((t) => t.category))),
  ];

  const filtered = RESUME_TEMPLATES.filter((t) => {
    const matchesCat = category === "All" || t.category === category;
    const q = search.toLowerCase();
    const matchesSearch =
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.recommendedRole.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleUseTemplate = (templateId: string) => {
    const current = getActiveResume();
    saveResume({ ...current, templateId });
    setActiveTemplateId(templateId);
    setPreviewTpl(null);
    toast.success("Template applied without losing any resume data.");
    router.push("/builder");
  };

  return (
    <AppShell title="Resume Template Gallery (18 Templates)">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Input
            placeholder="Search 18 ATS-friendly templates or roles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
            aria-label="Search resume templates"
          />
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
            {categories.map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={category === cat ? "default" : "outline"}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            const isActive = tpl.id === activeTemplateId;
            const sampleData = getSampleDataForTemplate(tpl.id);
            return (
              <Card key={tpl.id} className="flex flex-col justify-between overflow-hidden">
                {/* Real Live Thumbnail Preview */}
                <div className="relative h-64 overflow-hidden border-b border-[var(--border)] bg-slate-100 dark:bg-slate-900 p-3">
                  <div className="pointer-events-none origin-top-left scale-[0.34] sm:scale-[0.38] w-[215mm]">
                    <ResumePreview data={sampleData} templateId={tpl.id} />
                  </div>
                  <div className="absolute top-2 right-2 flex gap-1">
                    {tpl.isAtsFriendly && <Badge variant="success">ATS</Badge>}
                    {billingEnabled && tpl.isPro && <Badge variant="secondary">Pro</Badge>}
                  </div>
                </div>

                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{tpl.name}</CardTitle>
                  <CardDescription>
                    {tpl.category} • {tpl.recommendedRole}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-2.5 text-xs">
                  <p className="text-sm text-[var(--muted-foreground)]">{tpl.description}</p>
                  <div className="rounded border border-[var(--border)] bg-[var(--secondary)] p-2.5 space-y-1">
                    <div>
                      <span className="font-medium">Page Format:</span> {tpl.pageFormat}
                    </div>
                    <div>
                      <span className="font-medium">Exports:</span>{" "}
                      {tpl.supportedFormats.join(", ")}
                    </div>
                    <div className="truncate">
                      <span className="font-medium">License:</span> {tpl.licenseName} •{" "}
                      {tpl.attribution}
                    </div>
                    {tpl.sourceUrl && (
                      <a
                        href={tpl.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline"
                      >
                        Source Repository <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setPreviewPaper(
                        tpl.id === "international-cv" ? "a4" : "letter"
                      );
                      setPreviewTpl(tpl);
                    }}
                  >
                    <Expand className="h-3.5 w-3.5" /> Preview
                  </Button>
                  <Button
                    className="flex-1"
                    variant={isActive ? "secondary" : "default"}
                    onClick={() => handleUseTemplate(tpl.id)}
                  >
                    {isActive ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Active
                      </>
                    ) : (
                      "Use Template"
                    )}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Document Preview Modal */}
      {previewTpl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen preview of ${previewTpl.name}`}
          className="fixed inset-0 z-50 flex flex-col bg-black/75 backdrop-blur-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--card)] px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold">{previewTpl.name}</h2>
              <p className="text-xs text-[var(--muted-foreground)]">
                {previewTpl.recommendedRole} • {previewTpl.licenseName} ({previewTpl.attribution})
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={previewPaper === "letter" ? "default" : "outline"}
                onClick={() => setPreviewPaper("letter")}
              >
                US Letter
              </Button>
              <Button
                size="sm"
                variant={previewPaper === "a4" ? "default" : "outline"}
                onClick={() => setPreviewPaper("a4")}
              >
                A4
              </Button>
              <Button size="sm" onClick={() => handleUseTemplate(previewTpl.id)}>
                Use Template
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setPreviewTpl(null)}
                aria-label="Close fullscreen preview"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-4 sm:p-8 bg-slate-200 dark:bg-slate-950">
            <div className="mx-auto w-fit">
              <ResumePreview
                data={{
                  ...getSampleDataForTemplate(previewTpl.id),
                  formatting: {
                    ...getSampleDataForTemplate(previewTpl.id).formatting,
                    paperSize: previewPaper,
                  },
                }}
                templateId={previewTpl.id}
              />
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
