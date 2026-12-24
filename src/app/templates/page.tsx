"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { RESUME_TEMPLATES } from "@/lib/templates/registry";
import { getActiveResume, saveResume } from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";

export default function TemplatesGalleryPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Resume Template Gallery">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading templates...</div>
      </AppShell>
    );
  }
  return <TemplatesGalleryContent />;
}

function TemplatesGalleryContent() {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("All");
  const [activeTemplateId, setActiveTemplateId] = React.useState(() => getActiveResume().templateId);

  const categories = ["All", ...Array.from(new Set(RESUME_TEMPLATES.map((t) => t.category)))];

  const filtered = RESUME_TEMPLATES.filter((t) => {
    const matchesCat = category === "All" || t.category === category;
    const matchesSearch =
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleUseTemplate = (templateId: string) => {
    const current = getActiveResume();
    saveResume({ ...current, templateId });
    setActiveTemplateId(templateId);
    toast.success("Template applied without losing any resume data.");
    router.push("/builder");
  };

  return (
    <AppShell title="Resume Template Gallery">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Input
            placeholder="Search 16+ ATS-friendly templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
          <div className="flex flex-wrap gap-1.5">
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

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => {
            const isActive = tpl.id === activeTemplateId;
            return (
              <Card key={tpl.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{tpl.name}</CardTitle>
                    <div className="flex gap-1 shrink-0">
                      {tpl.isAtsFriendly && <Badge variant="success">ATS</Badge>}
                      {tpl.isPro && <Badge variant="secondary">Pro</Badge>}
                    </div>
                  </div>
                  <CardDescription>{tpl.category}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {tpl.description}
                  </p>
                  <div className="rounded border border-[var(--border)] bg-[var(--secondary)] p-2.5 text-xs space-y-1">
                    <div>
                      <span className="font-medium">License:</span> {tpl.licenseName}
                    </div>
                    <div className="truncate">
                      <span className="font-medium">Attribution:</span> {tpl.attribution}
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
                <CardFooter>
                  <Button
                    className="w-full"
                    variant={isActive ? "secondary" : "default"}
                    onClick={() => handleUseTemplate(tpl.id)}
                  >
                    {isActive ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Currently Active — Open Builder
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
    </AppShell>
  );
}
