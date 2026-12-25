"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Code2,
  FileEdit,
  FileSearch,
  FileText,
  Mail,
  MessageSquare,
  Plus,
  Sparkles,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  listApplications,
  listAtsHistory,
  listCoverLetters,
  listInterviewSessions,
  listRejectionRecords,
  listResumes,
  saveResume,
  setActiveResumeId,
  type StoredAtsHistory,
  type StoredCoverLetter,
  type StoredInterviewSession,
  type StoredJobApplication,
  type StoredResume,
} from "@/lib/store/workspace-store";
import { computeApplicationFunnel } from "@/lib/career/v4-engines";
import { createEmptyResume } from "@/lib/schema/resume";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();
  if (!hydrated) {
    return (
      <AppShell title="Dashboard">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading dashboard...</div>
      </AppShell>
    );
  }
  return <DashboardContent key={workspaceEpoch} />;
}

function DashboardContent() {
  const router = useRouter();
  const [resumes] = React.useState<StoredResume[]>(() => listResumes());
  const [atsHistory] = React.useState<StoredAtsHistory[]>(() => listAtsHistory());
  const [applications] = React.useState<StoredJobApplication[]>(() => listApplications());
  const [rejections] = React.useState(() => listRejectionRecords());
  const [coverLetters] = React.useState<StoredCoverLetter[]>(() => listCoverLetters());
  const [interviews] = React.useState<StoredInterviewSession[]>(() => listInterviewSessions());
  const funnel = computeApplicationFunnel(applications, rejections);

  const handleCreateResume = (fresherMode: boolean) => {
    const now = new Date().toISOString();
    const created = saveResume({
      id: crypto.randomUUID(),
      title: fresherMode ? "New Fresher Resume" : "New Professional Resume",
      templateId: fresherMode ? "indian-fresher" : "jakes-resume",
      editorMode: "visual",
      data: createEmptyResume(fresherMode),
      completenessScore: 0,
      createdAt: now,
      updatedAt: now,
    });
    setActiveResumeId(created.id);
    router.push("/builder");
  };

  return (
    <AppShell
      title="Dashboard"
      actions={
        <div className="flex items-center gap-2">
          <Link href="/import">
            <Button variant="outline" size="sm">
              <Upload className="h-4 w-4" /> Import
            </Button>
          </Link>
          <Button size="sm" onClick={() => handleCreateResume(false)}>
            <Plus className="h-4 w-4" /> New Resume
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Quick Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Saved Resumes</CardDescription>
              <CardTitle className="text-2xl">{resumes.length}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[var(--muted-foreground)]">
              <Link href="/saved-resumes" className="text-[var(--primary)] hover:underline">
                Manage resumes &amp; versions →
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>ATS Checks Run</CardDescription>
              <CardTitle className="text-2xl">{atsHistory.length}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[var(--muted-foreground)]">
              <Link href="/ats-checker" className="text-[var(--primary)] hover:underline">
                Run ATS compatibility check →
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Tracked Applications</CardDescription>
              <CardTitle className="text-2xl">{applications.length}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[var(--muted-foreground)]">
              <Link href="/job-tracker" className="text-[var(--primary)] hover:underline">
                Open Kanban &amp; table →
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Cover Letters &amp; Prep</CardDescription>
              <CardTitle className="text-2xl">
                {coverLetters.length + interviews.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[var(--muted-foreground)]">
              <Link href="/cover-letter" className="text-[var(--primary)] hover:underline">
                Generate cover letter →
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Career Readiness Funnel */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle>Career Application Funnel</CardTitle>
              <CardDescription>
                Real conversion rates computed strictly from your logged applications and outcome records.
              </CardDescription>
            </div>
            <Link href="/rejection-intelligence">
              <Button variant="outline" size="sm">
                Rejection Intelligence ({rejections.length})
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="grid gap-3 grid-cols-2 sm:grid-cols-5 text-xs">
            {[
              { label: "Applications", count: funnel.applications, sub: "Logged" },
              { label: "Shortlists", count: funnel.shortlists, sub: funnel.shortlistRatePct !== null ? `${funnel.shortlistRatePct}% rate` : "No data" },
              { label: "Assessments", count: funnel.assessments, sub: "Recorded" },
              { label: "Interviews", count: funnel.interviews, sub: funnel.interviewRatePct !== null ? `${funnel.interviewRatePct}% rate` : "No data" },
              { label: "Offers", count: funnel.offers, sub: funnel.offerRatePct !== null ? `${funnel.offerRatePct}% rate` : "No data" },
            ].map((stage) => (
              <div key={stage.label} className="rounded-md border border-[var(--border)] p-3">
                <div className="text-[var(--muted-foreground)]">{stage.label}</div>
                <div className="text-xl font-bold mt-0.5">{stage.count}</div>
                <div className="text-[11px] text-[var(--muted-foreground)]">{stage.sub}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Workspace Actions</CardTitle>
            <CardDescription>
              Jump directly into an editor, ATS analysis, or career preparation tool.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Button
              variant="outline"
              className="justify-start h-auto py-3"
              onClick={() => handleCreateResume(true)}
            >
              <FileText className="h-4 w-4 text-[var(--primary)]" />
              <div className="text-left">
                <div className="text-sm font-medium">Fresher / Student Resume</div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  Projects, internships &amp; coursework
                </div>
              </div>
            </Button>
            <Link href="/smart-apply" className="block">
              <Button variant="outline" className="w-full justify-start h-auto py-3">
                <Sparkles className="h-4 w-4 text-[var(--primary)]" />
                <div className="text-left">
                  <div className="text-sm font-medium">Smart Apply Studio</div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    1-click JD match &amp; application kit ZIP
                  </div>
                </div>
              </Button>
            </Link>
            <Link href="/jd-analyzer" className="block">
              <Button variant="outline" className="w-full justify-start h-auto py-3">
                <FileSearch className="h-4 w-4 text-[var(--primary)]" />
                <div className="text-left">
                  <div className="text-sm font-medium">Analyze Job Description</div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Extract required skills &amp; keywords
                  </div>
                </div>
              </Button>
            </Link>
            <Link href="/latex-studio" className="block">
              <Button variant="outline" className="w-full justify-start h-auto py-3">
                <Code2 className="h-4 w-4 text-[var(--primary)]" />
                <div className="text-left">
                  <div className="text-sm font-medium">Open LaTeX Studio</div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Monaco + isolated PDF compiler
                  </div>
                </div>
              </Button>
            </Link>
            <Link href="/ai-optimizer" className="block">
              <Button variant="outline" className="w-full justify-start h-auto py-3">
                <Sparkles className="h-4 w-4 text-[var(--primary)]" />
                <div className="text-left">
                  <div className="text-sm font-medium">AI Resume Optimizer</div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Side-by-side truthful tailoring
                  </div>
                </div>
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Resumes & ATS History */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Resumes</CardTitle>
                <CardDescription>Open in Visual Builder, Word Editor, or LaTeX Studio</CardDescription>
              </div>
              <Link href="/saved-resumes">
                <Button variant="ghost" size="sm">
                  View all
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {resumes.slice(0, 4).map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-[var(--border)] p-3"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{r.title}</div>
                    <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)] mt-0.5">
                      <span>Template: {r.templateId}</span>
                      <span>•</span>
                      <span>Completeness: {r.completenessScore}%</span>
                      <span>•</span>
                      <span>Updated {formatDate(r.updatedAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setActiveResumeId(r.id);
                        router.push("/builder");
                      }}
                    >
                      <FileText className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActiveResumeId(r.id);
                        router.push("/word-editor");
                      }}
                    >
                      <FileEdit className="h-3.5 w-3.5" /> Word
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent ATS &amp; Career Activity</CardTitle>
                <CardDescription>Latest compatibility estimates and saved sessions</CardDescription>
              </div>
              <Link href="/ats-checker">
                <Button variant="ghost" size="sm">
                  ATS Checker
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {atsHistory.length === 0 ? (
                <div className="rounded-md border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--muted-foreground)]">
                  No ATS analyses recorded yet.{" "}
                  <Link href="/ats-checker" className="text-[var(--primary)] hover:underline">
                    Run your first ATS check
                  </Link>
                  .
                </div>
              ) : (
                atsHistory.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-md border border-[var(--border)] p-3"
                  >
                    <div>
                      <div className="text-sm font-medium">{item.resumeTitle}</div>
                      <div className="text-xs text-[var(--muted-foreground)]">
                        {item.jobTitle || "General Resume Quality"} • {formatDate(item.createdAt)}
                      </div>
                    </div>
                    <Badge variant={item.overallScore >= 75 ? "success" : "warning"}>
                      {item.overallScore}/100
                    </Badge>
                  </div>
                ))
              )}

              <div className="grid grid-cols-3 gap-2 pt-2">
                <Link href="/cover-letter">
                  <Button variant="outline" size="sm" className="w-full">
                    <Mail className="h-3.5 w-3.5" /> Cover Letter
                  </Button>
                </Link>
                <Link href="/interview-prep">
                  <Button variant="outline" size="sm" className="w-full">
                    <MessageSquare className="h-3.5 w-3.5" /> Interview
                  </Button>
                </Link>
                <Link href="/job-tracker">
                  <Button variant="outline" size="sm" className="w-full">
                    <Briefcase className="h-3.5 w-3.5" /> Tracker
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
