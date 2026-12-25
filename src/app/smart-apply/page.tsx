"use client";

import * as React from "react";
import Link from "next/link";
import JSZip from "jszip";
import { toast } from "sonner";
import {
  ArrowRight,
  Briefcase,
  Check,
  FileArchive,
  Globe,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AtsAnalysisReport } from "@/lib/ats/engine";
import { applyMasterProfileToResume } from "@/lib/schema/master-profile";
import { calculateResumeCompleteness, type ResumeData } from "@/lib/schema/resume";
import { generateLatexFromResume } from "@/lib/latex/generator";
import {
  buildLearningRoadmap,
  generateApplicationEmail,
  generateRecruiterOutreach,
  generateTruthfulCoverLetterDraft,
} from "@/lib/career/toolkit";
import {
  createResumeVersion,
  getActiveResume,
  getMasterProfile,
  getPreferences,
  listApplications,
  listResumes,
  saveApplications,
  saveResume,
  setActiveResumeId,
  type StoredJobApplication,
  type StoredResume,
} from "@/lib/store/workspace-store";
import {
  upsertJobApplicationToCloud,
  upsertResumeToCloud,
  upsertVersionToCloud,
} from "@/lib/store/supabase-sync";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { slugifyFilename } from "@/lib/utils";

interface TailoringChange {
  id: string;
  section: string;
  originalText: string;
  suggestedText: string;
  reason: string;
  source: "gemini" | "deterministic";
  status: "pending" | "accepted" | "rejected";
}

interface ApplicationKit {
  coverLetter: string;
  recruiterOutreach: string;
  applicationEmail: string;
  interviewPrepMd: string;
  skillGapMd: string;
  latexSource: string;
}

export default function SmartApplyStudioPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Smart Apply Studio">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading Smart Apply Studio...</div>
      </AppShell>
    );
  }
  return <SmartApplyContent />;
}

function SmartApplyContent() {
  const [resumes] = React.useState<StoredResume[]>(() => listResumes());
  const [sourceMode, setSourceMode] = React.useState<"resume" | "master">("resume");
  const [selectedResumeId, setSelectedResumeId] = React.useState(() => getActiveResume().id);
  const [jdUrl, setJdUrl] = React.useState("");
  const [jdText, setJdText] = React.useState("");
  const [fetchingUrl, setFetchingUrl] = React.useState(false);

  const [analyzing, setAnalyzing] = React.useState(false);
  const [tailoring, setTailoring] = React.useState(false);
  const [downloadingKit, setDownloadingKit] = React.useState(false);
  const [savingTracker, setSavingTracker] = React.useState(false);

  const [tailoredData, setTailoredData] = React.useState<ResumeData>(() => getActiveResume().data);
  const [undoDataStack, setUndoDataStack] = React.useState<ResumeData[]>([]);
  const [beforeReport, setBeforeReport] = React.useState<AtsAnalysisReport | null>(null);
  const [afterReport, setAfterReport] = React.useState<AtsAnalysisReport | null>(null);
  const [changes, setChanges] = React.useState<TailoringChange[]>([]);
  const [kit, setKit] = React.useState<ApplicationKit | null>(null);

  const activeTemplateId =
    resumes.find((r) => r.id === selectedResumeId)?.templateId || "traditional-ats";

  const resolveCandidateData = React.useCallback((): ResumeData => {
    const selected = resumes.find((r) => r.id === selectedResumeId) ?? getActiveResume();
    if (sourceMode === "master") {
      return applyMasterProfileToResume(getMasterProfile(), selected.data);
    }
    return structuredClone(selected.data);
  }, [resumes, selectedResumeId, sourceMode]);

  const handleImportJdUrl = async () => {
    if (!jdUrl.trim()) {
      toast.error("Enter a public job posting URL first.");
      return;
    }
    setFetchingUrl(true);
    try {
      const res = await fetch("/api/jd/fetch-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jdUrl.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to fetch job URL.");
        return;
      }
      setJdText(json.rawText || "");
      if (json.promptInjectionDetected) {
        toast.warning("Suspicious prompt-injection text was stripped from the fetched page.");
      } else {
        toast.success("Job description imported from public URL.");
      }
    } catch {
      toast.error("Network error while fetching URL.");
    } finally {
      setFetchingUrl(false);
    }
  };

  const runAtsCheck = async (data: ResumeData): Promise<AtsAnalysisReport | null> => {
    const res = await fetch("/api/ats/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resume: data,
        templateId: activeTemplateId,
        jobDescription: jdText,
        runExtractionTest: true,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "ATS analysis failed.");
    }
    return json.report as AtsAnalysisReport;
  };

  const handleAnalyzeAndTailor = async () => {
    if (jdText.trim().length < 25) {
      toast.error("Paste or import a complete job description (at least 25 characters).");
      return;
    }

    const startingData = resolveCandidateData();
    setTailoredData(structuredClone(startingData));
    setUndoDataStack([]);
    setChanges([]);
    setAfterReport(null);

    setAnalyzing(true);
    let initialReport: AtsAnalysisReport | null = null;
    try {
      initialReport = await runAtsCheck(startingData);
      setBeforeReport(initialReport);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ATS analysis failed.");
      setAnalyzing(false);
      return;
    } finally {
      setAnalyzing(false);
    }

    // Generate truthful suggestions (Gemini if consented, else deterministic local tailoring)
    setTailoring(true);
    const nextChanges: TailoringChange[] = [];
    const prefs = getPreferences();

    if (prefs.aiDataConsent) {
      try {
        const res = await fetch("/api/ai/optimize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "jd_tailor",
            resume: startingData,
            jobDescription: jdText,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          const aiSugs = (json.suggestions || []) as Array<{
            id: string;
            targetSection: string;
            originalText: string;
            suggestedText: string;
            reason: string;
          }>;
          aiSugs.forEach((s) => {
            nextChanges.push({
              id: s.id || crypto.randomUUID(),
              section: s.targetSection,
              originalText: s.originalText,
              suggestedText: s.suggestedText,
              reason: s.reason,
              source: "gemini",
              status: "pending",
            });
          });
        }
      } catch {
        // Fall through cleanly to deterministic suggestions
      }
    }

    // Always offer a truthful deterministic summary alignment if AI did not return one
    if (nextChanges.length === 0 && initialReport?.parsedJd) {
      const roleTitle = initialReport.parsedJd.jobTitle || "Software Engineer";
      const matched = initialReport.matchedKeywords.slice(0, 6);
      const currentSummary = startingData.summary.trim();
      if (matched.length > 0) {
        const alignedSummary = currentSummary
          ? `${currentSummary} Aligned for ${roleTitle} responsibilities involving ${matched.join(", ")}.`
          : `Candidate targeting ${roleTitle} with verified experience in ${matched.join(", ")}.`;
        nextChanges.push({
          id: crypto.randomUUID(),
          section: "summary",
          originalText: currentSummary || "(empty summary)",
          suggestedText: alignedSummary,
          reason:
            "Highlights only already-verified skills matching the job description without inventing credentials or metrics.",
          source: "deterministic",
          status: "pending",
        });
      }
    }

    setChanges(nextChanges);

    // Build complete application kit
    const parsedJd = initialReport?.parsedJd;
    const company = parsedJd?.companyName || "Target Employer";
    const role = parsedJd?.jobTitle || "Target Role";
    const matched = initialReport?.matchedKeywords || [];
    const missing = [
      ...(initialReport?.requiredSkillsMissing || []),
      ...(initialReport?.preferredSkillsMissing || []),
    ];
    const roadmap = buildLearningRoadmap(missing);

    const coverLetter = generateTruthfulCoverLetterDraft(startingData, company, role, matched);
    const recruiterOutreach = generateRecruiterOutreach(startingData, company, role);
    const applicationEmail = generateApplicationEmail(startingData, company, role);
    const interviewPrepMd = [
      `# Interview Preparation Guide — ${role} at ${company}`,
      ``,
      `## Likely Role-Specific Questions`,
      `1. Walk through a production system or academic project where you used ${matched.slice(0, 3).join(", ") || "your core stack"}.`,
      `2. How did you handle a technical bottleneck or tight deadline? (Answer using STAR: Situation, Task, Action, Result.)`,
      `3. Explain your architectural decisions and trade-offs on your most recent project.`,
      ...(missing.length
        ? [`4. How are you ramping up on ${missing.slice(0, 3).join(", ")}?`]
        : []),
    ].join("\n");
    const skillGapMd = [
      `# Skill Gap & Learning Recommendations — ${role}`,
      ``,
      `- **Matched Keywords**: ${matched.join(", ") || "None detected"}`,
      `- **Missing Mandatory Skills**: ${(initialReport?.requiredSkillsMissing || []).join(", ") || "None"}`,
      `- **Missing Preferred Skills**: ${(initialReport?.preferredSkillsMissing || []).join(", ") || "None"}`,
      ``,
      `## Recommended Weekly Plan`,
      ...roadmap.map((r) => `- **${r.week} (${r.skill})**: ${r.action}`),
    ].join("\n");

    setKit({
      coverLetter,
      recruiterOutreach,
      applicationEmail,
      interviewPrepMd,
      skillGapMd,
      latexSource: generateLatexFromResume(startingData, activeTemplateId),
    });

    setTailoring(false);
    toast.success("Job analyzed and application kit prepared.");
  };

  const handleDecision = async (changeId: string, decision: "accepted" | "rejected") => {
    const item = changes.find((c) => c.id === changeId);
    if (!item || item.status === decision) return;

    let nextResume = tailoredData;
    if (decision === "accepted" && item.section === "summary") {
      setUndoDataStack((prev) => [...prev, structuredClone(tailoredData)]);
      nextResume = {
        ...tailoredData,
        summary: item.suggestedText,
      };
      setTailoredData(nextResume);
      if (kit) {
        setKit({ ...kit, latexSource: generateLatexFromResume(nextResume, activeTemplateId) });
      }
      try {
        const updatedAts = await runAtsCheck(nextResume);
        setAfterReport(updatedAts);
      } catch {
        // Keep UI responsive
      }
    }

    setChanges((prev) => prev.map((c) => (c.id === changeId ? { ...c, status: decision } : c)));
  };

  const handleUndoTailor = async () => {
    if (undoDataStack.length === 0) return;
    const prev = undoDataStack[undoDataStack.length - 1];
    setUndoDataStack((s) => s.slice(0, -1));
    setTailoredData(prev);
    setChanges((c) => c.map((x) => ({ ...x, status: "pending" })));
    try {
      setAfterReport(await runAtsCheck(prev));
    } catch {
      // ignore
    }
    toast.info("Reverted last accepted tailoring edit.");
  };

  const handleDownloadKitZip = async () => {
    if (!kit || !beforeReport) return;
    setDownloadingKit(true);
    try {
      const [pdfRes, docxRes] = await Promise.all([
        fetch("/api/export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            format: "pdf",
            templateId: activeTemplateId,
            filename: "resume",
            data: tailoredData,
          }),
        }),
        fetch("/api/export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            format: "docx",
            templateId: activeTemplateId,
            filename: "resume",
            data: tailoredData,
          }),
        }),
      ]);

      if (!pdfRes.ok || !docxRes.ok) {
        toast.error("Failed to generate PDF or DOCX resume for the kit.");
        return;
      }

      const zip = new JSZip();
      zip.file("resume.pdf", await pdfRes.arrayBuffer());
      zip.file("resume.docx", await docxRes.arrayBuffer());
      zip.file("resume.tex", kit.latexSource);
      zip.file("cover-letter.txt", kit.coverLetter);
      zip.file("recruiter-outreach.txt", kit.recruiterOutreach);
      zip.file("application-email.txt", kit.applicationEmail);
      zip.file("interview-prep.md", kit.interviewPrepMd);
      zip.file("skill-gap-and-roadmap.md", kit.skillGapMd);
      zip.file("ats-report.json", JSON.stringify(afterReport || beforeReport, null, 2));

      const blob = await zip.generateAsync({ type: "blob" });
      const roleSlug = slugifyFilename(beforeReport.parsedJd?.jobTitle || "application-kit");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `smart-apply-${roleSlug}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Downloaded complete application kit ZIP.");
    } catch {
      toast.error("Failed to package application kit ZIP.");
    } finally {
      setDownloadingKit(false);
    }
  };

  const handleSaveToTracker = async () => {
    if (!beforeReport) return;
    setSavingTracker(true);
    try {
      const now = new Date().toISOString();
      const company = beforeReport.parsedJd?.companyName || "Target Employer";
      const jobTitle = beforeReport.parsedJd?.jobTitle || "Target Role";
      const newResume = saveResume({
        id: crypto.randomUUID(),
        title: `${jobTitle} — ${company}`,
        templateId: activeTemplateId,
        editorMode: "visual",
        data: tailoredData,
        completenessScore: calculateResumeCompleteness(tailoredData).score,
        createdAt: now,
        updatedAt: now,
      });

      const resCloud = await upsertResumeToCloud(newResume);
      if (!resCloud.ok) {
        toast.error(`Cloud save failed while saving tailored resume: ${resCloud.error}`);
        return;
      }

      const ver = createResumeVersion(newResume, `Smart Apply: ${company}`);
      await upsertVersionToCloud(ver);

      const newApp: StoredJobApplication = {
        id: crypto.randomUUID(),
        company,
        jobTitle,
        jobDescription: jdText,
        applicationUrl: jdUrl.trim(),
        applicationDate: now.slice(0, 10),
        resumeId: newResume.id,
        resumeTitle: newResume.title,
        notes: `ATS Estimate: ${(afterReport || beforeReport).overallScore}/100 (Eligibility: ${(afterReport || beforeReport).eligibilityStatus})`,
        status: "preparing",
        updatedAt: now,
      };
      const allApps = [newApp, ...listApplications()];
      saveApplications(allApps);
      const appCloud = await upsertJobApplicationToCloud(newApp);
      if (!appCloud.ok) {
        toast.error(`Saved locally, but Job Tracker cloud sync failed: ${appCloud.error}`);
        return;
      }
      setActiveResumeId(newResume.id);
      toast.success("Saved tailored resume version and job entry to Tracker.");
    } finally {
      setSavingTracker(false);
    }
  };

  return (
    <AppShell title="Smart Apply Studio">
      <div className="space-y-6">
        <div className="rounded-md border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/40 px-4 py-2.5 text-xs text-blue-900 dark:text-blue-200">
          Human-in-the-Loop Guarantee: Smart Apply Studio derives tailoring suggestions solely from
          your verified resume/profile facts and never submits applications or messages
          automatically.
        </div>

        {/* Step 1 & 2: Source & JD */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>1. Candidate Source</CardTitle>
              <CardDescription>
                Choose your verified Master Profile or an existing resume.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={sourceMode === "resume" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSourceMode("resume")}
                >
                  Saved Resume
                </Button>
                <Button
                  type="button"
                  variant={sourceMode === "master" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSourceMode("master")}
                >
                  Master Profile
                </Button>
              </div>

              {sourceMode === "resume" && (
                <div className="space-y-1.5">
                  <Label>Select Resume</Label>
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
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <Link href="/import">
                  <Button variant="outline" size="sm">
                    <Upload className="h-3.5 w-3.5" /> Import PDF / DOCX
                  </Button>
                </Link>
                <Link href="/master-profile">
                  <Button variant="ghost" size="sm">
                    Edit Master Profile <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>2. Target Job Description</CardTitle>
              <CardDescription>
                Import a public job posting URL or paste the full job description text.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="https://example.com/careers/software-engineer (optional)"
                  value={jdUrl}
                  onChange={(e) => setJdUrl(e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleImportJdUrl}
                  disabled={fetchingUrl}
                >
                  <Globe className="h-4 w-4" />
                  {fetchingUrl ? "Fetching..." : "Import URL"}
                </Button>
              </div>
              <Textarea
                rows={6}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste the job title, required skills, preferred skills, experience, and responsibilities..."
              />
              <Button
                className="w-full"
                onClick={handleAnalyzeAndTailor}
                disabled={analyzing || tailoring}
              >
                <Sparkles className="h-4 w-4" />
                {analyzing || tailoring
                  ? "Analyzing & Generating Application Kit..."
                  : "Analyze JD, Tailor Truthfully & Build Kit"}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Before & After ATS + Eligibility */}
        {beforeReport && (
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>3. Compatibility Estimate &amp; Eligibility</CardTitle>
                <CardDescription>
                  Role: {beforeReport.parsedJd?.jobTitle || "Target Role"} • Employer:{" "}
                  {beforeReport.parsedJd?.companyName || "Not specified"}
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">
                  Before ATS Est: {beforeReport.overallScore}/100
                </Badge>
                {afterReport && (
                  <Badge variant="success">
                    After ATS Est: {afterReport.overallScore}/100
                  </Badge>
                )}
                <Badge
                  variant={
                    (afterReport || beforeReport).eligibilityStatus === "met"
                      ? "success"
                      : (afterReport || beforeReport).eligibilityStatus === "unmet"
                        ? "warning"
                        : "secondary"
                  }
                >
                  Eligibility: {(afterReport || beforeReport).eligibilityStatus}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 text-xs">
              <div className="space-y-1">
                <div className="font-semibold">Matched Keywords</div>
                <div className="flex flex-wrap gap-1">
                  {(afterReport || beforeReport).matchedKeywords.map((kw) => (
                    <Badge key={kw} variant="success">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <div className="font-semibold">Missing Mandatory / Preferred Skills</div>
                <div className="flex flex-wrap gap-1">
                  {[
                    ...(afterReport || beforeReport).requiredSkillsMissing,
                    ...(afterReport || beforeReport).preferredSkillsMissing,
                  ].map((s) => (
                    <Badge key={s} variant="warning">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Diff Review */}
        {changes.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>4. Review Tailored Changes</CardTitle>
                <CardDescription>
                  Accept or reject each change individually before exporting.
                </CardDescription>
              </div>
              {undoDataStack.length > 0 && (
                <Button variant="outline" size="sm" onClick={handleUndoTailor}>
                  <RotateCcw className="h-3.5 w-3.5" /> Undo
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {changes.map((c) => (
                <div key={c.id} className="rounded-md border border-[var(--border)] p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase">
                      {c.section} ({c.source})
                    </span>
                    <Badge variant={c.status === "accepted" ? "success" : c.status === "rejected" ? "destructive" : "secondary"}>
                      {c.status}
                    </Badge>
                  </div>
                  <div className="grid gap-2 md:grid-cols-2">
                    <div className="rounded bg-[var(--muted)] p-2">
                      <div className="font-semibold mb-1">Original</div>
                      <p>{c.originalText}</p>
                    </div>
                    <div className="rounded bg-emerald-50 dark:bg-emerald-950/30 p-2">
                      <div className="font-semibold mb-1">Suggested</div>
                      <p>{c.suggestedText}</p>
                    </div>
                  </div>
                  <p className="text-[var(--muted-foreground)]">Reason: {c.reason}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => handleDecision(c.id, "accepted")}>
                      <Check className="h-3.5 w-3.5" /> Accept
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleDecision(c.id, "rejected")}>
                      <X className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Complete Kit & Save to Tracker */}
        {kit && (
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>5. Complete Application Kit &amp; Job Tracker</CardTitle>
                <CardDescription>
                  Download PDF, DOCX, LaTeX, cover letter, recruiter outreach, email, interview guide, and skill gap report in one ZIP.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleDownloadKitZip} disabled={downloadingKit}>
                  <FileArchive className="h-4 w-4" />
                  {downloadingKit ? "Packaging ZIP..." : "Download Complete Kit ZIP"}
                </Button>
                <Button variant="outline" onClick={handleSaveToTracker} disabled={savingTracker}>
                  <Briefcase className="h-4 w-4" />
                  {savingTracker ? "Saving..." : "Save Job & Resume to Tracker"}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2 text-xs">
              <div className="space-y-1">
                <div className="font-semibold">Personalized Cover Letter</div>
                <pre className="max-h-48 overflow-y-auto rounded border border-[var(--border)] bg-[var(--muted)] p-3 whitespace-pre-wrap">
                  {kit.coverLetter}
                </pre>
              </div>
              <div className="space-y-1">
                <div className="font-semibold">Recruiter Outreach &amp; Application Email</div>
                <pre className="max-h-48 overflow-y-auto rounded border border-[var(--border)] bg-[var(--muted)] p-3 whitespace-pre-wrap">
                  {`${kit.recruiterOutreach}\n\n---\n\n${kit.applicationEmail}`}
                </pre>
              </div>
              <div className="space-y-1">
                <div className="font-semibold">Interview Preparation Questions</div>
                <pre className="max-h-40 overflow-y-auto rounded border border-[var(--border)] bg-[var(--muted)] p-3 whitespace-pre-wrap">
                  {kit.interviewPrepMd}
                </pre>
              </div>
              <div className="space-y-1">
                <div className="font-semibold">Skill Gap &amp; Learning Roadmap</div>
                <pre className="max-h-40 overflow-y-auto rounded border border-[var(--border)] bg-[var(--muted)] p-3 whitespace-pre-wrap">
                  {kit.skillGapMd}
                </pre>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
