"use client";

import * as React from "react";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2, Download, Gauge } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  appendAtsHistory,
  listResumes,
  type StoredResume,
} from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { recordAtsAnalysisInCloud } from "@/lib/store/supabase-sync";
import type { AtsAnalysisReport, AtsWeights } from "@/lib/ats/engine";

export default function AtsCheckerPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="ATS Compatibility Checker">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading ATS checker...</div>
      </AppShell>
    );
  }
  return <AtsCheckerContent />;
}

function AtsCheckerContent() {
  const [resumes] = React.useState<StoredResume[]>(() => listResumes());
  const [selectedResumeId, setSelectedResumeId] = React.useState(() => listResumes()[0]?.id ?? "");
  const [jdText, setJdText] = React.useState("");
  const [weights, setWeights] = React.useState<AtsWeights>({
    keywords: 30,
    skills: 25,
    experience: 20,
    formatting: 15,
    completeness: 10,
  });
  const [loading, setLoading] = React.useState(false);
  const [report, setReport] = React.useState<AtsAnalysisReport | null>(null);
  const [extractionSample, setExtractionSample] = React.useState("");

  const runCheck = async () => {
    const target = resumes.find((r) => r.id === selectedResumeId);
    if (!target) {
      toast.error("Select a resume first.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/ats/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: target.data,
          templateId: target.templateId,
          jobDescription: jdText,
          weights,
          runExtractionTest: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "ATS check failed.");
        return;
      }
      setReport(json.report);
      setExtractionSample(json.extractionTest?.sample || "");
      const historyEntry = {
        id: crypto.randomUUID(),
        resumeTitle: target.title,
        jobTitle: json.report.parsedJd?.jobTitle || "General Quality Check",
        overallScore: json.report.overallScore,
        generalQualityScore: json.report.generalQualityScore,
        createdAt: new Date().toISOString(),
      };
      appendAtsHistory(historyEntry);
      const cloudRes = await recordAtsAnalysisInCloud(historyEntry, json.report, target.id);
      if (!cloudRes.ok) {
        toast.warning(`ATS computed locally; cloud save failed: ${cloudRes.error}`);
      } else {
        toast.success("ATS analysis & PDF text extraction test complete.");
      }
    } catch {
      toast.error("Network error during ATS analysis.");
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = (format: "json" | "md") => {
    if (!report) return;
    const content =
      format === "json"
        ? JSON.stringify(report, null, 2)
        : [
            `# CareerAlign AI — ATS Compatibility Estimate`,
            `Overall: ${report.overallScore}/100 | General Quality: ${report.generalQualityScore}/100 | Parseability: ${report.documentParseabilityScore}/100`,
            `Length: ${report.resumeLengthAssessment}`,
            ``,
            `## Disclaimer`,
            report.disclaimer,
            ``,
            `## Actionable Fixes`,
            ...(report.actionableFixes?.map(
              (f) => `- [${f.severity.toUpperCase()}] (${f.category}) ${f.title}: ${f.suggestion}`
            ) || ["None"]),
          ].join("\n");
    const blob = new Blob([content], {
      type: format === "json" ? "application/json" : "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ats-report.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell title="ATS Compatibility Checker">
      <div className="space-y-6">
        <div className="rounded-md border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/40 px-4 py-2.5 text-xs text-blue-900 dark:text-blue-200">
          Transparency Notice: CareerAlign AI provides a deterministic + document-parseability
          compatibility estimate. It is not an official employer-specific ATS score and does not
          guarantee interview selection.
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Configure ATS Check</CardTitle>
              <CardDescription>
                Select a resume, optionally paste a job description, and adjust scoring weights.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Resume to Analyze</Label>
                <Select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                >
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Job Description (Optional)</Label>
                <Textarea
                  rows={8}
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  placeholder="Paste target job description here, or leave blank for general resume quality scoring..."
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Configurable Scoring Weights</Label>
                <div className="grid grid-cols-5 gap-2">
                  {(
                    [
                      ["keywords", "KW"],
                      ["skills", "Skills"],
                      ["experience", "Exp"],
                      ["formatting", "Fmt"],
                      ["completeness", "Comp"],
                    ] as const
                  ).map(([k, label]) => (
                    <div key={k} className="space-y-1">
                      <span className="text-[11px] text-[var(--muted-foreground)]">{label}</span>
                      <Input
                        type="number"
                        className="h-8 text-xs"
                        value={weights[k]}
                        onChange={(e) =>
                          setWeights({ ...weights, [k]: Number(e.target.value) || 0 })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <Button className="w-full" onClick={runCheck} disabled={loading}>
                <Gauge className="h-4 w-4" />
                {loading ? "Analyzing & Testing PDF Extraction..." : "Run ATS Compatibility Check"}
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>ATS Analysis Report</CardTitle>
                <CardDescription>
                  Includes real exported PDF text extraction verification.
                </CardDescription>
              </div>
              {report && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => downloadReport("json")}>
                    <Download className="h-3.5 w-3.5" /> JSON
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => downloadReport("md")}>
                    <Download className="h-3.5 w-3.5" /> MD
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent>
              {!report ? (
                <p className="text-sm text-[var(--muted-foreground)]">
                  Run an analysis to view category scores, missing skills, keyword checks, and
                  exported PDF parseability results.
                </p>
              ) : (
                <div className="space-y-5">
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-[var(--border)] p-3">
                      <div className="text-[11px] text-[var(--muted-foreground)]">Overall Score</div>
                      <div className="text-2xl font-bold">{report.overallScore}/100</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border)] p-3">
                      <div className="text-[11px] text-[var(--muted-foreground)]">General Quality</div>
                      <div className="text-2xl font-bold">{report.generalQualityScore}/100</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border)] p-3">
                      <div className="text-[11px] text-[var(--muted-foreground)]">PDF/DOCX Parseability</div>
                      <div className="text-2xl font-bold">{report.documentParseabilityScore}/100</div>
                    </div>
                    <div className="rounded-lg border border-[var(--border)] p-3">
                      <div className="text-[11px] text-[var(--muted-foreground)]">JD Match / Eligibility</div>
                      <div className="text-lg font-bold">
                        {report.hasJobDescription
                          ? `${report.jdMatchingScore ?? 0}% / ${report.jobEligibilityScore ?? 0}%`
                          : "No JD"}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Length: {report.resumeLengthAssessment} • PDF chars:{" "}
                    {report.parseabilityDiagnostics.pdfExtractedChars} • DOCX chars:{" "}
                    {report.parseabilityDiagnostics.docxExtractedChars} • Reading Order:{" "}
                    {report.parseabilityDiagnostics.readingOrderOk ? "OK" : "Risk"}
                  </div>

                  {/* Category Breakdown */}
                  <div className="space-y-2">
                    {Object.entries(report.categoryScores).map(([name, cat]) => (
                      <div key={name} className="rounded-md border border-[var(--border)] p-3">
                        <div className="flex justify-between text-sm font-medium capitalize">
                          <span>{name}</span>
                          <span>
                            {cat.score} / {cat.max}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {cat.explanation}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Keywords & Skills */}
                  {report.hasJobDescription && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="text-xs font-semibold mb-1.5 flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Matched Keywords (
                          {report.matchedKeywords.length})
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {report.matchedKeywords.map((kw) => (
                            <Badge key={kw} variant="success">
                              {kw}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold mb-1.5 flex items-center gap-1 text-amber-700 dark:text-amber-400">
                          <AlertCircle className="h-3.5 w-3.5" /> Missing Keywords (
                          {report.missingKeywords.length})
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {report.missingKeywords.map((kw) => (
                            <Badge key={kw} variant="warning">
                              {kw}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Actionable Fixes */}
                  {report.actionableFixes && report.actionableFixes.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)]">
                        Severity-Ranked Fixes &amp; Bullet Diagnostics
                      </div>
                      <div className="space-y-1.5">
                        {report.actionableFixes.map((fix, i) => (
                          <div key={i} className="rounded-md border border-[var(--border)] p-2.5 text-xs flex items-start gap-2">
                            <Badge
                              variant={
                                fix.severity === "critical"
                                  ? "destructive"
                                  : fix.severity === "warning"
                                    ? "warning"
                                    : "secondary"
                              }
                            >
                              {fix.severity}
                            </Badge>
                            <div>
                              <span className="font-medium">{fix.title}:</span>{" "}
                              <span className="text-[var(--muted-foreground)]">{fix.suggestion}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {report.prioritizedRecommendations.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)]">
                        Prioritized Recommendations
                      </div>
                      <ul className="list-disc pl-5 text-xs space-y-1">
                        {report.prioritizedRecommendations.map((rec, i) => (
                          <li key={i}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Exported PDF Text Extraction Test */}
                  {extractionSample && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)]">
                        Actual Exported PDF Text Extraction Sample
                      </div>
                      <pre className="max-h-36 overflow-y-auto rounded-md border border-[var(--border)] bg-[var(--muted)] p-2.5 text-[11px] whitespace-pre-wrap">
                        {extractionSample}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
