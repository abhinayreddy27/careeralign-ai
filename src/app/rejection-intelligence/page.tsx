"use client";

import * as React from "react";
import { toast } from "sonner";
import { AlertCircle, BarChart3, MailWarning, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  analyzeRejectionPatterns,
  parseRejectionEmail,
  type RejectionOutcomeCategory,
} from "@/lib/career/v4-engines";
import {
  listApplications,
  listRejectionRecords,
  listResumes,
  saveRejectionRecords,
  type StoredRejectionRecord,
} from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";

const OUTCOME_LABELS: Record<RejectionOutcomeCategory, string> = {
  no_response: "No Response",
  rejected_before_interview: "Rejected Before Interview",
  assessment_invitation: "Assessment Invitation",
  assessment_unsuccessful: "Assessment Unsuccessful",
  interview_invitation: "Interview Invitation",
  interview_unsuccessful: "Interview Unsuccessful",
  offer: "Offer Received",
  withdrawn: "Withdrawn",
};

export default function RejectionIntelligencePage() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();
  if (!hydrated) {
    return (
      <AppShell title="Rejection Intelligence Center">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">
          Loading Rejection Intelligence...
        </div>
      </AppShell>
    );
  }
  return <RejectionIntelligenceContent key={workspaceEpoch} />;
}

function RejectionIntelligenceContent() {
  const [records, setRecords] = React.useState<StoredRejectionRecord[]>(() =>
    listRejectionRecords()
  );
  const [resumes] = React.useState(() => listResumes());
  const [apps] = React.useState(() => listApplications());

  const [rawEmail, setRawEmail] = React.useState("");
  const [employer, setEmployer] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [stage, setStage] = React.useState<RejectionOutcomeCategory>("rejected_before_interview");
  const [explicitReason, setExplicitReason] = React.useState("");
  const [isGeneric, setIsGeneric] = React.useState(true);
  const [missingSkillsText, setMissingSkillsText] = React.useState("");
  const [channel, setChannel] = React.useState("Company Careers Portal");
  const [resumeTitle, setResumeTitle] = React.useState(() => listResumes()[0]?.title || "Default Resume");
  const [notes, setNotes] = React.useState("");

  const handleParseEmail = () => {
    if (!rawEmail.trim()) {
      toast.error("Paste an employer message or rejection email first.");
      return;
    }
    const parsed = parseRejectionEmail(rawEmail);
    if (parsed.employer) setEmployer(parsed.employer);
    if (parsed.jobTitle) setJobTitle(parsed.jobTitle);
    setStage(parsed.stage);
    setExplicitReason(parsed.explicitReason);
    setIsGeneric(parsed.isGenericTemplate);
    toast.success("Parsed outcome details. Review before saving.");
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!employer.trim() || !jobTitle.trim()) {
      toast.error("Employer and Job Title are required.");
      return;
    }
    const entry: StoredRejectionRecord = {
      id: crypto.randomUUID(),
      employer: employer.trim(),
      jobTitle: jobTitle.trim(),
      applicationDate: apps.find((a) => a.company.toLowerCase() === employer.trim().toLowerCase())?.applicationDate || "",
      rejectionDate: new Date().toISOString().slice(0, 10),
      stage,
      explicitReason: explicitReason.trim() || "Unknown / Generic employer message",
      isGenericTemplate: isGeneric,
      missingSkills: missingSkillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      channel,
      resumeTitle,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...records];
    setRecords(next);
    saveRejectionRecords(next);
    setRawEmail("");
    setEmployer("");
    setJobTitle("");
    setExplicitReason("");
    setMissingSkillsText("");
    setNotes("");
    toast.success("Outcome saved privately to your local Rejection Intelligence log.");
  };

  const patterns = analyzeRejectionPatterns(
    records.map((r) => ({ stage: r.stage, missingSkills: r.missingSkills }))
  );

  return (
    <AppShell title="Rejection Intelligence Center">
      <div className="space-y-6">
        <div className="rounded-md border border-[var(--border)] bg-[var(--secondary)] px-4 py-2.5 text-xs text-[var(--muted-foreground)]">
          Privacy &amp; Honesty Guarantee: Pasted rejection emails stay strictly private in your
          browser workspace. Generic employer rejections are never turned into fabricated feedback,
          and correlations do not imply causation.
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MailWarning className="h-4 w-4 text-[var(--primary)]" />
                Parse Rejection Email or Log Outcome
              </CardTitle>
              <CardDescription>
                Paste a response email to extract stage and any explicitly stated reasons.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">Employer Email Text (Optional)</Label>
                <Textarea
                  rows={4}
                  value={rawEmail}
                  onChange={(e) => setRawEmail(e.target.value)}
                  placeholder="Thank you for applying to the Backend Engineer position at Acme..."
                />
                <Button type="button" variant="outline" size="sm" onClick={handleParseEmail}>
                  Extract Employer, Role &amp; Stage
                </Button>
              </div>

              <form onSubmit={handleSaveRecord} className="space-y-3 border-t border-[var(--border)] pt-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Employer</Label>
                    <Input value={employer} onChange={(e) => setEmployer(e.target.value)} placeholder="Acme Cloud" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Job Title</Label>
                    <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Software Engineer" />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Recruitment Stage / Outcome</Label>
                    <Select
                      value={stage}
                      onChange={(e) => setStage(e.target.value as RejectionOutcomeCategory)}
                    >
                      {Object.entries(OUTCOME_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Resume Version Used</Label>
                    <Select value={resumeTitle} onChange={(e) => setResumeTitle(e.target.value)}>
                      {resumes.map((r) => (
                        <option key={r.id} value={r.title}>
                          {r.title}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Application Channel</Label>
                    <Input value={channel} onChange={(e) => setChannel(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Missing JD Skills (comma-separated)</Label>
                    <Input
                      value={missingSkillsText}
                      onChange={(e) => setMissingSkillsText(e.target.value)}
                      placeholder="Kubernetes, Terraform"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Confirmed vs Unknown Reason</Label>
                  <Input
                    value={explicitReason}
                    onChange={(e) => setExplicitReason(e.target.value)}
                    placeholder="Generic template / Hiring freeze / Experience mismatch"
                  />
                </div>

                <Button type="submit" className="w-full">
                  <Plus className="h-4 w-4" /> Record Outcome in Learning Loop
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[var(--primary)]" />
                Outcome Learning Loop Analytics
              </CardTitle>
              <CardDescription>{patterns.note}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded border border-[var(--border)] p-2.5">
                  <div className="text-[var(--muted-foreground)]">Total Logged</div>
                  <div className="text-lg font-bold">{patterns.totalRecorded}</div>
                </div>
                <div className="rounded border border-[var(--border)] p-2.5">
                  <div className="text-[var(--muted-foreground)]">Pre-Interview</div>
                  <div className="text-lg font-bold">{patterns.byStage.rejected_before_interview}</div>
                </div>
                <div className="rounded border border-[var(--border)] p-2.5">
                  <div className="text-[var(--muted-foreground)]">Assessments</div>
                  <div className="text-lg font-bold">
                    {patterns.byStage.assessment_invitation + patterns.byStage.assessment_unsuccessful}
                  </div>
                </div>
                <div className="rounded border border-[var(--border)] p-2.5">
                  <div className="text-[var(--muted-foreground)]">Interviews</div>
                  <div className="text-lg font-bold">
                    {patterns.byStage.interview_invitation + patterns.byStage.interview_unsuccessful}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="font-semibold">Recurring Missing Skills in Unsuccessful Roles</div>
                {patterns.topMissingSkillsInUnsuccessful.length === 0 ? (
                  <p className="text-[var(--muted-foreground)]">
                    No recurring skill gaps logged yet. Add missing skills from JDs when recording outcomes.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {patterns.topMissingSkillsInUnsuccessful.map((item) => (
                      <Badge key={item.skill} variant="warning">
                        {item.skill} ({item.count})
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="font-semibold">Logged Outcome History ({records.length})</div>
                {records.length === 0 ? (
                  <p className="text-[var(--muted-foreground)]">
                    No outcomes recorded yet. Paste a rejection email or log an application response.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {records.map((r) => (
                      <div key={r.id} className="rounded border border-[var(--border)] p-2.5 flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="font-semibold">
                            {r.employer} — {r.jobTitle}
                          </div>
                          <div className="text-[var(--muted-foreground)]">
                            Stage: {OUTCOME_LABELS[r.stage]} • Channel: {r.channel} • Resume: {r.resumeTitle}
                          </div>
                          <div className="flex items-center gap-1 text-[11px]">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            <span>{r.explicitReason}</span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-red-600 shrink-0"
                          onClick={() => {
                            const next = records.filter((x) => x.id !== r.id);
                            setRecords(next);
                            saveRejectionRecords(next);
                          }}
                          aria-label="Delete outcome record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
