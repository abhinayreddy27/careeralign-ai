"use client";

import * as React from "react";
import Link from "next/link";
import JSZip from "jszip";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Download,
  FileArchive,
  Globe,
  RotateCcw,
  ShieldCheck,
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
import { parseJobDescription } from "@/lib/ats/jd-parser";
import { applyMasterProfileToResume } from "@/lib/schema/master-profile";
import { calculateResumeCompleteness, type ResumeData } from "@/lib/schema/resume";
import { generateLatexFromResume } from "@/lib/latex/generator";
import { getTemplateById } from "@/lib/templates/registry";
import {
  buildLearningRoadmap,
  generateApplicationEmail,
  generateRecruiterOutreach,
  generateTruthfulCoverLetterDraft,
  generateTruthfulSummaryForTarget,
} from "@/lib/career/toolkit";
import {
  applySafeGrammarAndFormattingFixes,
  buildFinalApplicationReport,
  evaluateApplicationReadiness,
  evaluateWritingQuality,
  generateRecruiterReview,
  recommendTemplateForCandidateAndJd,
  type ApplicationReadinessReport,
  type FinalApplicationReport,
  type RecruiterReviewReport,
  type WritingQualityReport,
} from "@/lib/career/v4-engines";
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
  recordAtsAnalysisInCloud,
  upsertJobApplicationToCloud,
  upsertResumeToCloud,
  upsertVersionToCloud,
} from "@/lib/store/supabase-sync";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { slugifyFilename } from "@/lib/utils";

interface TailoringChange {
  id: string;
  section: string;
  originalText: string;
  suggestedText: string;
  reason: string;
  factSource: string;
  source: "gemini" | "deterministic";
  status: "pending" | "accepted" | "rejected";
}

interface ApplicationKit {
  coverLetter: string;
  recruiterOutreach: string;
  applicationEmail: string;
  interviewPrepMd: string;
  skillGapMd: string;
  recruiterReviewMd: string;
  finalReportMd: string;
  latexSource: string;
}

export default function SmartApplyStudioPage() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();
  if (!hydrated) {
    return (
      <AppShell title="Smart Apply Studio">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading Smart Apply Studio...</div>
      </AppShell>
    );
  }
  return <SmartApplyContent key={workspaceEpoch} />;
}

function SmartApplyContent() {
  const [resumes] = React.useState<StoredResume[]>(() => listResumes());
  const [sourceMode, setSourceMode] = React.useState<"resume" | "master">("resume");
  const [selectedResumeId, setSelectedResumeId] = React.useState(() => getActiveResume().id);
  const [jdUrl, setJdUrl] = React.useState("");
  const [jdText, setJdText] = React.useState("");
  const [fetchingUrl, setFetchingUrl] = React.useState(false);

  const [runningAgent, setRunningAgent] = React.useState(false);
  const [pipelineStage, setPipelineStage] = React.useState("");
  const [downloadingKit, setDownloadingKit] = React.useState(false);
  const [savingTracker, setSavingTracker] = React.useState(false);
  const abortRef = React.useRef<AbortController | null>(null);

  const [tailoredData, setTailoredData] = React.useState<ResumeData>(() => getActiveResume().data);
  const [selectedTemplateId, setSelectedTemplateId] = React.useState(
    () => getActiveResume().templateId || "traditional-ats"
  );
  const [templateRecommendationReason, setTemplateRecommendationReason] = React.useState("");
  const [undoDataStack, setUndoDataStack] = React.useState<ResumeData[]>([]);

  const [readinessReport, setReadinessReport] = React.useState<ApplicationReadinessReport | null>(null);
  const [writingReport, setWritingReport] = React.useState<WritingQualityReport | null>(null);
  const [recruiterReview, setRecruiterReview] = React.useState<RecruiterReviewReport | null>(null);
  const [beforeReport, setBeforeReport] = React.useState<AtsAnalysisReport | null>(null);
  const [afterReport, setAfterReport] = React.useState<AtsAnalysisReport | null>(null);
  const [finalReport, setFinalReport] = React.useState<FinalApplicationReport | null>(null);
  const [grammarFixesApplied, setGrammarFixesApplied] = React.useState<string[]>([]);
  const [changes, setChanges] = React.useState<TailoringChange[]>([]);
  const [kit, setKit] = React.useState<ApplicationKit | null>(null);

  const resolveCandidateData = React.useCallback((): {
    data: ResumeData;
    templateId: string;
  } => {
    const selected = resumes.find((r) => r.id === selectedResumeId) ?? getActiveResume();
    if (sourceMode === "master") {
      return {
        data: applyMasterProfileToResume(getMasterProfile(), selected.data),
        templateId: selected.templateId || "traditional-ats",
      };
    }
    return {
      data: structuredClone(selected.data),
      templateId: selected.templateId || "traditional-ats",
    };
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

  const runAtsCheck = async (
    data: ResumeData,
    tplId: string,
    signal?: AbortSignal
  ): Promise<AtsAnalysisReport> => {
    const res = await fetch("/api/ats/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resume: data,
        templateId: tplId,
        jobDescription: jdText,
        runExtractionTest: true,
      }),
      signal,
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "ATS analysis failed.");
    }
    return json.report as AtsAnalysisReport;
  };

  const buildKitDocs = (params: {
    data: ResumeData;
    tplId: string;
    report: AtsAnalysisReport;
    recruiter: RecruiterReviewReport;
    final: FinalApplicationReport;
  }): ApplicationKit => {
    const { data, tplId, report, recruiter, final } = params;
    const parsedJd = report.parsedJd;
    const company = parsedJd?.companyName || "Target Employer";
    const role = parsedJd?.jobTitle || "Target Role";
    const matched = report.matchedKeywords || [];
    const missing = [...(report.requiredSkillsMissing || []), ...(report.preferredSkillsMissing || [])];
    const roadmap = buildLearningRoadmap(missing);

    const coverLetter = generateTruthfulCoverLetterDraft(data, company, role, matched);
    const recruiterOutreach = generateRecruiterOutreach(data, company, role);
    const applicationEmail = generateApplicationEmail(data, company, role);
    const interviewPrepMd = [
      `# Interview Preparation Guide — ${role} at ${company}`,
      ``,
      `## Role & Technical Questions`,
      ...recruiter.recruiterQuestions.map((q, idx) => `${idx + 1}. ${q}`),
      ``,
      `## HR & Behavioral Practice (STAR Method)`,
      `1. Describe a challenging milestone and the measurable steps you took (Situation, Task, Action, Result).`,
      `2. Why does your verified background match ${company}'s ${role} responsibilities?`,
      ...(missing.length
        ? [`3. How are you building hands-on familiarity with ${missing.slice(0, 3).join(", ")}?`]
        : []),
    ].join("\n");

    const skillGapMd = [
      `# Skill Gap & Learning Recommendations — ${role}`,
      ``,
      `- **Matched Keywords**: ${matched.join(", ") || "None detected"}`,
      `- **Missing Mandatory Skills**: ${report.requiredSkillsMissing.join(", ") || "None"}`,
      `- **Missing Preferred Skills**: ${report.preferredSkillsMissing.join(", ") || "None"}`,
      ``,
      `## Weekly Learning Tasks`,
      ...roadmap.map((r) => `- **${r.week} (${r.skill})**: ${r.action}`),
    ].join("\n");

    const recruiterReviewMd = [
      `# Independent Candidate-Side Resume Review — ${role}`,
      ``,
      `> ${recruiter.disclaimer}`,
      ``,
      `## Strengths`,
      ...(recruiter.strengths.map((s) => `- ${s}`) || ["- None noted"]),
      ``,
      `## Weaknesses & Uncertainties`,
      ...recruiter.weaknesses.map((w) => `- [Weakness] ${w}`),
      ...recruiter.uncertainties.map((u) => `- [Uncertain] ${u}`),
      ``,
      `## Likely Interview Questions`,
      ...recruiter.recruiterQuestions.map((q, idx) => `${idx + 1}. ${q}`),
    ].join("\n");

    const finalReportMd = [
      `# Final Application Readiness Report — ${final.targetRole} at ${final.targetCompany}`,
      `Readiness State: **${final.readinessState.replace(/_/g, " ").toUpperCase()}**`,
      ``,
      `## Observed Validation Metrics`,
      `- Original ATS Compatibility Estimate: ${final.observedResults.beforeAtsScore}/100`,
      `- Updated ATS Compatibility Estimate: ${final.observedResults.afterAtsScore}/100`,
      `- Exported PDF Validation: ${final.observedResults.pdfValidation}`,
      `- Exported DOCX Validation: ${final.observedResults.docxValidation}`,
      `- Writing Quality Score: ${final.observedResults.writingScore}/100`,
      ``,
      `## Qualification & Eligibility Status`,
      ...final.mandatoryStatusSummary.map((line) => `- ${line}`),
      ``,
      `## Employer Decisions Unknown`,
      ...final.unknownEmployerDecisions.map((u) => `- ${u}`),
    ].join("\n");

    return {
      coverLetter,
      recruiterOutreach,
      applicationEmail,
      interviewPrepMd,
      skillGapMd,
      recruiterReviewMd,
      finalReportMd,
      latexSource: generateLatexFromResume(data, tplId),
    };
  };

  const handleAnalyzeAndTailor = async () => {
    if (jdText.trim().length < 25) {
      toast.error("Paste or import a complete job description (at least 25 characters).");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRunningAgent(true);
    setUndoDataStack([]);
    setChanges([]);
    setAfterReport(null);
    setFinalReport(null);

    try {
      // Step 1-4: Parse JD, resolve candidate facts, check readiness, select template
      setPipelineStage("Step 1/4: Parsing JD & checking application readiness...");
      const master = getMasterProfile();
      const { data: startingData } = resolveCandidateData();
      const parsedJd = parseJobDescription(jdText);
      const readiness = evaluateApplicationReadiness(startingData, parsedJd, jdText, master);
      setReadinessReport(readiness);

      const recommended = recommendTemplateForCandidateAndJd(startingData, parsedJd);
      setSelectedTemplateId(recommended.templateId);
      setTemplateRecommendationReason(recommended.reason);

      // Step 2: Baseline ATS & Document Validation
      setPipelineStage("Step 2/4: Running baseline ATS & PDF/DOCX extraction validation...");
      const initialAts = await runAtsCheck(startingData, recommended.templateId, controller.signal);
      setBeforeReport(initialAts);

      // Step 3: Safe grammar/formatting cleanup + Truthful tailoring suggestions (bounded single pass)
      setPipelineStage("Step 3/4: Checking human writing quality & generating truthful suggestions...");
      const safeCleanup = applySafeGrammarAndFormattingFixes(startingData);
      setGrammarFixesApplied(safeCleanup.changesApplied);
      const workingData = safeCleanup.updated;
      setTailoredData(workingData);

      const nextChanges: TailoringChange[] = [];
      const prefs = getPreferences();
      if (prefs.aiDataConsent) {
        try {
          const aiRes = await fetch("/api/ai/optimize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "tailor_jd",
              resume: workingData,
              jobDescription: jdText,
            }),
            signal: controller.signal,
          });
          if (aiRes.ok) {
            const json = await aiRes.json();
            const aiSugs = (json.suggestions || []) as Array<{
              id: string;
              targetSection: string;
              originalText: string;
              suggestedText: string;
              reason: string;
            }>;
            aiSugs.slice(0, 6).forEach((s) => {
              nextChanges.push({
                id: s.id || crypto.randomUUID(),
                section: s.targetSection,
                originalText: s.originalText,
                suggestedText: s.suggestedText,
                reason: s.reason,
                factSource: sourceMode === "master" ? "Master Candidate Profile" : "Selected Saved Resume",
                source: "gemini",
                status: "pending",
              });
            });
          }
        } catch {
          // Non-fatal fallback to deterministic synthesis
        }
      }

      if (nextChanges.length === 0) {
        const verifiedMatchedSkills = Array.from(
          new Set([
            ...(initialAts.skillEvidence?.filter((e) => e.matched).map((e) => e.skill) ?? []),
            ...initialAts.matchedKeywords,
          ])
        );
        const synthesized = generateTruthfulSummaryForTarget(
          workingData,
          parsedJd.jobTitle,
          verifiedMatchedSkills
        );
        const currentSummary = workingData.summary.trim();
        if (synthesized && synthesized !== currentSummary) {
          nextChanges.push({
            id: crypto.randomUUID(),
            section: "summary",
            originalText: currentSummary || "(empty summary)",
            suggestedText: synthesized,
            reason:
              "Concise, evidence-grounded summary combining your verified role/projects and matching candidate skills.",
            factSource: sourceMode === "master" ? "Master Candidate Profile" : "Selected Saved Resume",
            source: "deterministic",
            status: "pending",
          });
        }
      }
      setChanges(nextChanges);

      // Step 4: Revalidate safe-cleaned resume, run writing + recruiter reviews, build Final Report & Kit
      setPipelineStage("Step 4/4: Revalidating exports, writing quality & recruiter review...");
      const revalidatedAts = await runAtsCheck(workingData, recommended.templateId, controller.signal);
      setAfterReport(revalidatedAts);

      const writing = evaluateWritingQuality(workingData);
      setWritingReport(writing);
      const recruiter = generateRecruiterReview(workingData, parsedJd, readiness, writing);
      setRecruiterReview(recruiter);

      const final = buildFinalApplicationReport({
        parsedJd,
        readiness,
        writing,
        beforeReport: initialAts,
        afterReport: revalidatedAts,
        changesPerformed: safeCleanup.changesApplied,
      });
      setFinalReport(final);
      setKit(
        buildKitDocs({
          data: workingData,
          tplId: recommended.templateId,
          report: revalidatedAts,
          recruiter,
          final,
        })
      );

      toast.success("Smart Apply validation & application kit complete.");
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        toast.info("Smart Apply workflow cancelled.");
      } else {
        toast.error(err instanceof Error ? err.message : "Smart Apply failed.");
      }
    } finally {
      setRunningAgent(false);
      setPipelineStage("");
    }
  };

  const syncTailoredReports = async (
    nextResume: ResumeData,
    performedChanges: string[]
  ) => {
    const updatedAts = await runAtsCheck(nextResume, selectedTemplateId);
    setAfterReport(updatedAts);
    const writing = evaluateWritingQuality(nextResume);
    setWritingReport(writing);
    const updatedReadiness = updatedAts.parsedJd
      ? evaluateApplicationReadiness(nextResume, updatedAts.parsedJd, jdText, getMasterProfile())
      : readinessReport;
    if (updatedReadiness) setReadinessReport(updatedReadiness);
    if (updatedReadiness && beforeReport) {
      const recruiter = generateRecruiterReview(
        nextResume,
        updatedAts.parsedJd,
        updatedReadiness,
        writing
      );
      setRecruiterReview(recruiter);
      const final = buildFinalApplicationReport({
        parsedJd: updatedAts.parsedJd,
        readiness: updatedReadiness,
        writing,
        beforeReport,
        afterReport: updatedAts,
        changesPerformed: performedChanges,
      });
      setFinalReport(final);
      setKit(
        buildKitDocs({
          data: nextResume,
          tplId: selectedTemplateId,
          report: updatedAts,
          recruiter,
          final,
        })
      );
    }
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
      try {
        await syncTailoredReports(nextResume, [
          ...grammarFixesApplied,
          `Accepted ${item.section} update`,
        ]);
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
      await syncTailoredReports(prev, grammarFixesApplied);
    } catch {
      // ignore
    }
    toast.info("Reverted last accepted tailoring edit.");
  };

  const handleDownloadKitZip = async () => {
    if (!kit || !beforeReport) return;
    setDownloadingKit(true);
    try {
      const [pdfRes, docxRes, latexZipRes] = await Promise.all([
        fetch("/api/export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            format: "pdf",
            templateId: selectedTemplateId,
            filename: "resume",
            data: tailoredData,
          }),
        }),
        fetch("/api/export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            format: "docx",
            templateId: selectedTemplateId,
            filename: "resume",
            data: tailoredData,
          }),
        }),
        fetch("/api/export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            format: "zip",
            templateId: selectedTemplateId,
            filename: "latex-project",
            data: tailoredData,
          }),
        }),
      ]);

      if (!pdfRes.ok || !docxRes.ok || !latexZipRes.ok) {
        toast.error("Failed to generate one or more document exports for the kit.");
        return;
      }

      const zip = new JSZip();
      zip.file("resume.pdf", await pdfRes.arrayBuffer());
      zip.file("resume.docx", await docxRes.arrayBuffer());
      zip.file("resume.tex", kit.latexSource);
      zip.file("latex-project.zip", await latexZipRes.arrayBuffer());
      zip.file("cover-letter.txt", kit.coverLetter);
      zip.file("recruiter-outreach.txt", kit.recruiterOutreach);
      zip.file("application-email.txt", kit.applicationEmail);
      zip.file("interview-prep.md", kit.interviewPrepMd);
      zip.file("skill-gap-and-roadmap.md", kit.skillGapMd);
      zip.file("recruiter-review.md", kit.recruiterReviewMd);
      zip.file("final-application-report.md", kit.finalReportMd);
      zip.file("ats-report.json", JSON.stringify(afterReport || beforeReport, null, 2));

      const blob = await zip.generateAsync({ type: "blob" });
      const roleSlug = slugifyFilename(beforeReport.parsedJd?.jobTitle || "application-kit");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `smart-apply-${roleSlug}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Downloaded complete verified application kit ZIP.");
    } catch {
      toast.error("Failed to package application kit ZIP.");
    } finally {
      setDownloadingKit(false);
    }
  };

  const handleSaveToTracker = async () => {
    const activeAts = afterReport || beforeReport;
    if (!activeAts) return;
    setSavingTracker(true);
    try {
      const now = new Date().toISOString();
      const company = activeAts.parsedJd?.companyName || "Target Employer";
      const jobTitle = activeAts.parsedJd?.jobTitle || "Target Role";
      const newResume = saveResume({
        id: crypto.randomUUID(),
        title: `${jobTitle} — ${company}`,
        templateId: selectedTemplateId,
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

      await recordAtsAnalysisInCloud(
        {
          id: crypto.randomUUID(),
          resumeTitle: newResume.title,
          jobTitle,
          overallScore: activeAts.overallScore,
          generalQualityScore: activeAts.generalQualityScore,
          createdAt: now,
        },
        activeAts as unknown as Record<string, unknown>,
        newResume.id
      );

      const newApp: StoredJobApplication = {
        id: crypto.randomUUID(),
        company,
        jobTitle,
        jobDescription: jdText,
        applicationUrl: jdUrl.trim(),
        applicationDate: now.slice(0, 10),
        resumeId: newResume.id,
        resumeTitle: newResume.title,
        atsScore: activeAts.overallScore,
        readinessState: readinessReport?.readinessState,
        channel: jdUrl.trim() ? "Company Portal / URL" : "Direct / Manual",
        notes: `ATS Estimate: ${activeAts.overallScore}/100 | Readiness: ${readinessReport?.readinessState || "reviewed"}`,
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
      toast.success("Saved tailored resume, ATS snapshot & job entry to Tracker.");
    } finally {
      setSavingTracker(false);
    }
  };

  return (
    <AppShell title="Smart Apply Studio">
      <div className="space-y-6">
        <div className="rounded-md border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/40 px-4 py-2.5 text-xs text-blue-900 dark:text-blue-200">
          Human-in-the-Loop Readiness Agent: Parses JDs, checks eligibility honestly without
          fabricating facts, validates exported PDF/DOCX bytes, and never submits applications or
          messages automatically.
        </div>

        {/* Step 1 & 2: Candidate Source & JD */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>1. Candidate Facts Source</CardTitle>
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
                    Master Profile <ArrowRight className="h-3.5 w-3.5" />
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
                  placeholder="https://example.com/careers/role (optional)"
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
                placeholder="Paste the job title, employer, required skills, preferred skills, eligibility criteria, and responsibilities..."
              />
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={handleAnalyzeAndTailor}
                  disabled={runningAgent}
                >
                  <Sparkles className="h-4 w-4" />
                  {runningAgent ? pipelineStage || "Running Agent..." : "Analyze JD, Tailor Truthfully & Build Kit"}
                </Button>
                {runningAgent && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => abortRef.current?.abort()}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Application Readiness Checker */}
        {readinessReport && (
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[var(--primary)]" />
                  Application Readiness Checker
                </CardTitle>
                <CardDescription>
                  Recommended Template: <strong>{getTemplateById(selectedTemplateId).name}</strong> —{" "}
                  {templateRecommendationReason}
                </CardDescription>
              </div>
              <Badge
                variant={
                  readinessReport.readinessState === "ready_for_review"
                    ? "success"
                    : readinessReport.readinessState === "mandatory_not_met"
                      ? "destructive"
                      : "warning"
                }
              >
                {readinessReport.readinessState.replace(/_/g, " ").toUpperCase()}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                {readinessReport.checks.map((chk) => (
                  <div key={chk.id} className="rounded-md border border-[var(--border)] p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{chk.label}</span>
                      <Badge
                        variant={
                          chk.status === "met"
                            ? "success"
                            : chk.status === "unmet"
                              ? "destructive"
                              : chk.status === "missing_info"
                                ? "warning"
                                : "secondary"
                        }
                      >
                        {chk.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-[var(--muted-foreground)]">{chk.evidence}</p>
                    <p className="text-[11px] text-[var(--foreground)]">{chk.recommendation}</p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[var(--muted-foreground)]">{readinessReport.disclaimer}</p>
            </CardContent>
          </Card>
        )}

        {/* Multi-Stage Final Report & Export Validation */}
        {finalReport && afterReport && (
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Final Application Readiness &amp; Document Validation Report</CardTitle>
                <CardDescription>
                  Role: {finalReport.targetRole} • Employer: {finalReport.targetCompany}
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">
                  Before ATS Est: {finalReport.observedResults.beforeAtsScore}/100
                </Badge>
                <Badge variant="success">
                  Updated ATS Est: {finalReport.observedResults.afterAtsScore}/100
                </Badge>
                <Badge variant="secondary">
                  Writing Quality: {finalReport.observedResults.writingScore}/100
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3 text-xs">
              <div className="rounded border border-[var(--border)] p-3 space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Observed Validation Results
                </div>
                <div>PDF: {finalReport.observedResults.pdfValidation}</div>
                <div>DOCX: {finalReport.observedResults.docxValidation}</div>
                {grammarFixesApplied.length > 0 && (
                  <div className="text-emerald-700 dark:text-emerald-400">
                    Safe Grammar/Dedup Fixes: {grammarFixesApplied.join(" ")}
                  </div>
                )}
              </div>
              <div className="rounded border border-[var(--border)] p-3 space-y-1.5">
                <div className="font-semibold">Matched &amp; Missing Skills</div>
                <div className="flex flex-wrap gap-1">
                  {afterReport.skillEvidence && afterReport.skillEvidence.length > 0
                    ? afterReport.skillEvidence
                        .filter((e) => e.matched)
                        .slice(0, 8)
                        .map((e) => (
                          <Badge
                            key={e.skill}
                            variant="success"
                            title={
                              e.evidenceSources.length > 0
                                ? `Verified in ${e.evidenceSources.join(", ")}`
                                : undefined
                            }
                          >
                            {e.skill}
                            {e.evidenceSources[0] ? ` (${e.evidenceSources[0]})` : ""}
                          </Badge>
                        ))
                    : afterReport.matchedKeywords.slice(0, 8).map((kw) => (
                        <Badge key={kw} variant="success">
                          {kw}
                        </Badge>
                      ))}
                  {afterReport.requiredSkillsMissing.slice(0, 6).map((s) => (
                    <Badge key={s} variant="warning">
                      Missing: {s}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="rounded border border-[var(--border)] p-3 space-y-1.5">
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> Employer Decisions Unknown
                </div>
                {finalReport.unknownEmployerDecisions.map((u, i) => (
                  <p key={i} className="text-[var(--muted-foreground)]">
                    • {u}
                  </p>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recruiter Review & Human Writing Quality */}
        {recruiterReview && writingReport && (
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Candidate-Side Recruiter Review</CardTitle>
                <CardDescription>{recruiterReview.disclaimer}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div>
                  <div className="font-semibold mb-1">Strengths</div>
                  {recruiterReview.strengths.map((s, i) => (
                    <p key={i}>• {s}</p>
                  ))}
                </div>
                {recruiterReview.weaknesses.length > 0 && (
                  <div>
                    <div className="font-semibold mb-1 text-amber-700 dark:text-amber-400">
                      Weaknesses to Address
                    </div>
                    {recruiterReview.weaknesses.map((w, i) => (
                      <p key={i}>• {w}</p>
                    ))}
                  </div>
                )}
                <div>
                  <div className="font-semibold mb-1">Questions a Recruiter May Ask</div>
                  {recruiterReview.recruiterQuestions.map((q, i) => (
                    <p key={i}>
                      {i + 1}. {q}
                    </p>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Human-Quality Writing Diagnostics ({writingReport.score}/100)
                </CardTitle>
                <CardDescription>
                  Word count: {writingReport.wordCount} • Repeated verbs:{" "}
                  {writingReport.repeatedVerbs.join(", ") || "None"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {writingReport.issues.length === 0 ? (
                  <p className="text-emerald-700 dark:text-emerald-400">
                    No writing clichés, buzzwords, or duplicate skills detected.
                  </p>
                ) : (
                  writingReport.issues.map((issue, idx) => (
                    <div key={idx} className="rounded border border-[var(--border)] p-2">
                      <Badge variant={issue.severity === "warning" ? "warning" : "secondary"} className="mr-2">
                        {issue.rule}
                      </Badge>
                      <span>{issue.message}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Diff Review */}
        {changes.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Review Tailored Changes</CardTitle>
                <CardDescription>
                  Accept or reject each change individually before downloading your kit.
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold uppercase">
                      {c.section} ({c.source}) • Fact Source: {c.factSource}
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
                <CardTitle>Complete Application Kit &amp; Job Tracker</CardTitle>
                <CardDescription>
                  Verified PDF, DOCX, LaTeX TEX &amp; ZIP, cover letter, recruiter outreach, email,
                  interview guide, skill gap roadmap, recruiter review, and final readiness report.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button onClick={handleDownloadKitZip} disabled={downloadingKit}>
                  <FileArchive className="h-4 w-4" />
                  {downloadingKit ? "Packaging ZIP..." : "Download Complete Kit ZIP"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const blob = new Blob([kit.finalReportMd], { type: "text/markdown;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "final-application-report.md";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> Report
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
