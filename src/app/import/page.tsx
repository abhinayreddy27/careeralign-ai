"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, FileUp, Upload } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResumeData } from "@/lib/schema/resume";
import { saveResume, setActiveResumeId } from "@/lib/store/workspace-store";

interface ImportResponse {
  fileName: string;
  fileType: string;
  resume: ResumeData;
  extractedText: string;
  uncertainFields: string[];
  warnings: string[];
  detectedSections: string[];
}

export default function ResumeImportPage() {
  const router = useRouter();
  const [dragging, setDragging] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<ImportResponse | null>(null);
  const [preserveOriginal, setPreserveOriginal] = React.useState(true);

  const handleFile = async (file: File) => {
    if (file.size > 4 * 1024 * 1024) {
      toast.error("File exceeds the 4 MB limit.");
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/import", { method: "POST", body: formData });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to import file.");
        return;
      }
      setResult(json);
      toast.success(`Parsed ${file.name} (${json.fileType.toUpperCase()}). Please verify fields.`);
    } catch {
      toast.error("Upload failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptImport = () => {
    if (!result) return;
    const now = new Date().toISOString();
    const created = saveResume({
      id: crypto.randomUUID(),
      title: result.resume.personalInfo.fullName
        ? `${result.resume.personalInfo.fullName} (Imported)`
        : `Imported — ${result.fileName}`,
      templateId: "traditional-ats",
      editorMode: "visual",
      data: result.resume,
      completenessScore: 0,
      createdAt: now,
      updatedAt: now,
    });
    setActiveResumeId(created.id);
    toast.success("Imported resume saved to your workspace.");
    router.push("/builder");
  };

  return (
    <AppShell title="Import Resume">
      <div className="space-y-6 max-w-4xl">
        <Card>
          <CardHeader>
            <CardTitle>Upload Existing Resume</CardTitle>
            <CardDescription>
              Supports PDF, DOCX, LaTeX (.tex), LaTeX Project (.zip), JSON, TXT, Markdown (.md),
              and HTML. Max 4 MB (Vercel Hobby limit).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files[0];
                if (file) handleFile(file);
              }}
              className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 text-center transition-colors ${
                dragging
                  ? "border-[var(--primary)] bg-[var(--accent)]"
                  : "border-[var(--border)]"
              }`}
            >
              <Upload className="h-8 w-8 text-[var(--muted-foreground)] mb-3" />
              <p className="text-sm font-medium">
                Drag and drop your resume file here, or choose from disk
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                PDF, DOCX, TEX, ZIP, JSON, TXT, MD, HTML
              </p>
              <label className="mt-4">
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.docx,.tex,.zip,.json,.txt,.md,.html,.htm"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                  }}
                />
                <span className="inline-flex items-center gap-2 rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-foreground)] cursor-pointer hover:opacity-90">
                  <FileUp className="h-4 w-4" />
                  {loading ? "Extracting..." : "Select File"}
                </span>
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <input
                type="checkbox"
                checked={preserveOriginal}
                onChange={(e) => setPreserveOriginal(e.target.checked)}
              />
              Preserve reference to original uploaded file metadata (never shared publicly)
            </label>
          </CardContent>
        </Card>

        {result && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Verify Extracted Resume Data</CardTitle>
                  <CardDescription>
                    File: {result.fileName} • Detected sections:{" "}
                    {result.detectedSections.join(", ") || "Basic header"}
                  </CardDescription>
                </div>
                <Button onClick={handleAcceptImport}>
                  <CheckCircle2 className="h-4 w-4" /> Confirm &amp; Open in Builder
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {result.warnings.length > 0 && (
                <div className="rounded-md border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 p-3 text-xs space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" /> Extraction Warnings
                  </div>
                  {result.warnings.map((w, i) => (
                    <div key={i}>• {w}</div>
                  ))}
                </div>
              )}

              {result.uncertainFields.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--muted-foreground)]">
                    Uncertain / Missing Fields (Please review):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.uncertainFields.map((f) => (
                      <Badge key={f} variant="warning">
                        {f}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Full Name</Label>
                  <Input
                    value={result.resume.personalInfo.fullName}
                    onChange={(e) =>
                      setResult({
                        ...result,
                        resume: {
                          ...result.resume,
                          personalInfo: {
                            ...result.resume.personalInfo,
                            fullName: e.target.value,
                          },
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Email</Label>
                  <Input
                    value={result.resume.personalInfo.email}
                    onChange={(e) =>
                      setResult({
                        ...result,
                        resume: {
                          ...result.resume,
                          personalInfo: {
                            ...result.resume.personalInfo,
                            email: e.target.value,
                          },
                        },
                      })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Extracted Raw Text Preview</Label>
                <pre className="max-h-56 overflow-y-auto rounded-md border border-[var(--border)] bg-[var(--muted)] p-3 text-xs whitespace-pre-wrap">
                  {result.extractedText.slice(0, 3500)}
                </pre>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
