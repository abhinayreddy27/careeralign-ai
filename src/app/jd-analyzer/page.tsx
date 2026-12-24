"use client";

import * as React from "react";
import { toast } from "sonner";
import { AlertTriangle, FileSearch, Upload } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { parseJobDescription, type ParsedJobDescription } from "@/lib/ats/jd-parser";

const SAMPLE_JD = `Job Title: Full-Stack Software Engineer
Company: Acme Cloud Inc.
Location: Remote / Bengaluru

Responsibilities:
- Design and ship scalable web applications using TypeScript, React, Next.js, and Node.js.
- Optimize PostgreSQL schemas, indexes, and REST/GraphQL APIs for low latency.
- Containerize services with Docker and automate CI/CD pipelines via GitHub Actions.

Required Qualifications:
- 2+ years of experience with TypeScript, React, Next.js, PostgreSQL, and Docker.
- Bachelor's degree in Computer Science or equivalent practical experience.

Preferred Qualifications:
- Experience with Kubernetes, Terraform, AWS, and OpenTelemetry observability.`;

export default function JdAnalyzerPage() {
  const [rawText, setRawText] = React.useState(SAMPLE_JD);
  const [parsed, setParsed] = React.useState<ParsedJobDescription | null>(null);

  const handleAnalyze = () => {
    if (!rawText.trim()) {
      toast.error("Please paste or upload a job description.");
      return;
    }
    const result = parseJobDescription(rawText);
    setParsed(result);
    if (result.promptInjectionDetected) {
      toast.warning("Suspicious prompt-injection text was detected and sanitized.");
    } else {
      toast.success("Job description analyzed.");
    }
  };

  const handleUploadTxt = async (file: File) => {
    const text = await file.text();
    setRawText(text);
    toast.success(`Loaded ${file.name}`);
  };

  return (
    <AppShell title="Job Description Analyzer">
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Paste or Upload Job Description</CardTitle>
            <CardDescription>
              Treated as untrusted data. Embedded prompt instructions are automatically sanitized.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              rows={15}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste job description text here..."
            />
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--primary)] cursor-pointer hover:underline">
                <Upload className="h-3.5 w-3.5" /> Load .txt / .md file
                <input
                  type="file"
                  accept=".txt,.md"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadTxt(f);
                  }}
                />
              </label>
              <Button onClick={handleAnalyze}>
                <FileSearch className="h-4 w-4" /> Analyze JD
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Extracted Job Requirements</CardTitle>
            <CardDescription>
              Classified into required, preferred, and optional keywords.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!parsed ? (
              <p className="text-sm text-[var(--muted-foreground)]">
                Click &quot;Analyze JD&quot; to extract skills, qualifications, and keywords.
              </p>
            ) : (
              <div className="space-y-4 text-sm">
                {parsed.promptInjectionDetected && (
                  <div className="rounded-md border border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40 p-3 text-xs flex items-center gap-2 text-red-800 dark:text-red-200">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Prompt-injection attempt detected and neutralized before analysis.
                  </div>
                )}

                <div className="grid gap-2 sm:grid-cols-3 rounded-md border border-[var(--border)] p-3">
                  <div>
                    <div className="text-xs text-[var(--muted-foreground)]">Job Title</div>
                    <div className="font-medium">{parsed.jobTitle || "Not specified"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--muted-foreground)]">Company</div>
                    <div className="font-medium">{parsed.companyName || "Not specified"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--muted-foreground)]">Location</div>
                    <div className="font-medium">{parsed.location || "Not specified"}</div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)] mb-1.5">
                    Required Technical Skills
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {parsed.requiredTechnicalSkills.length ? (
                      parsed.requiredTechnicalSkills.map((s) => (
                        <Badge key={s}>{s}</Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--muted-foreground)]">None detected</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)] mb-1.5">
                    Preferred Technical Skills
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {parsed.preferredTechnicalSkills.length ? (
                      parsed.preferredTechnicalSkills.map((s) => (
                        <Badge key={s} variant="secondary">
                          {s}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--muted-foreground)]">None detected</span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)] mb-1.5">
                    Soft Skills &amp; Industry Terminology
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[...parsed.softSkills, ...parsed.industryTerminology].map((s) => (
                      <Badge key={s} variant="outline">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                {parsed.experienceRequirements.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)] mb-1">
                      Experience &amp; Education Requirements
                    </div>
                    <ul className="list-disc pl-5 text-xs space-y-1 text-[var(--muted-foreground)]">
                      {[...parsed.experienceRequirements, ...parsed.educationalQualifications].map(
                        (req, i) => (
                          <li key={i}>{req}</li>
                        )
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
