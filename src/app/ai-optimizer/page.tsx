"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, Sparkles, Undo2, X } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getActiveResume,
  getPreferences,
  savePreferences,
  saveResume,
  type StoredResume,
} from "@/lib/store/workspace-store";
import { applyAiSuggestion } from "@/lib/ai/apply-suggestion";
import { upsertResumeToCloud } from "@/lib/store/supabase-sync";
import { ResumeData } from "@/lib/schema/resume";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";

interface Suggestion {
  id: string;
  targetSection: string;
  originalText: string;
  suggestedText: string;
  reason: string;
  status?: "pending" | "accepted" | "rejected";
}

export default function AiOptimizerPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="AI Resume Optimizer">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading optimizer...</div>
      </AppShell>
    );
  }
  return <AiOptimizerContent />;
}

function AiOptimizerContent() {
  const [resume, setResume] = React.useState<StoredResume | null>(() => getActiveResume());
  const [mode, setMode] = React.useState("tailor_jd");
  const [jd, setJd] = React.useState("");
  const [consent, setConsent] = React.useState(() => getPreferences().aiDataConsent);
  const [loading, setLoading] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<Suggestion[]>([]);
  const [keywords, setKeywords] = React.useState<string[]>([]);
  const [undoStack, setUndoStack] = React.useState<ResumeData[]>([]);

  const handleConsentChange = (checked: boolean) => {
    setConsent(checked);
    const prefs = getPreferences();
    savePreferences({ ...prefs, aiDataConsent: checked });
  };

  const handleOptimize = async () => {
    if (!resume) return;
    if (!consent) {
      toast.error("Please acknowledge the AI privacy notice before sending resume data.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/ai/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          resume: resume.data,
          jobDescription: jd,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "AI optimization failed.");
        return;
      }
      setSuggestions(
        (json.suggestions || []).map((s: Suggestion) => ({ ...s, status: "pending" }))
      );
      setKeywords(json.keywordSuggestions || []);
      toast.success("AI suggestions generated. Review each change below.");
    } catch {
      toast.error("Network error calling AI optimizer.");
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (item: Suggestion) => {
    if (!resume) return;
    const result = applyAiSuggestion(resume.data, item);
    if (!result.applied) {
      toast.error(result.reason);
      return;
    }
    setUndoStack((prev) => [...prev, result.previousResume]);
    const saved = saveResume({ ...resume, data: result.updatedResume });
    setResume(saved);
    setSuggestions((prev) =>
      prev.map((s) => (s.id === item.id ? { ...s, status: "accepted" } : s))
    );
    const cloudRes = await upsertResumeToCloud(saved);
    if (!cloudRes.ok) {
      toast.error(`Saved locally, but cloud sync failed: ${cloudRes.error}`);
      return;
    }
    toast.success("Applied approved suggestion to your resume.");
  };

  const handleUndo = async () => {
    if (!resume || undoStack.length === 0) return;
    const prevData = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    const saved = saveResume({ ...resume, data: prevData });
    setResume(saved);
    const cloudRes = await upsertResumeToCloud(saved);
    if (!cloudRes.ok) {
      toast.error(`Reverted locally, but cloud sync failed: ${cloudRes.error}`);
      return;
    }
    toast.success("Reverted last applied AI suggestion.");
  };

  const handleReject = (id: string) => {
    setSuggestions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: "rejected" } : s))
    );
  };

  return (
    <AppShell
      title="AI Resume Optimizer"
      actions={
        undoStack.length > 0 ? (
          <Button variant="outline" size="sm" onClick={handleUndo}>
            <Undo2 className="h-4 w-4" /> Undo Last Change
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {/* Privacy & Staging Notice */}
        <div className="rounded-md border border-[var(--border)] bg-[var(--secondary)] p-4 text-xs space-y-2">
          <div className="font-semibold">
            AI Privacy &amp; Non-Commercial Staging Notice
          </div>
          <p className="text-[var(--muted-foreground)]">
            <strong>Staging Policy:</strong> In zero-cost staging mode, use{" "}
            <strong>synthetic test resumes only</strong>. Real personal resume AI processing is
            disabled until a privacy-compliant paid API agreement is configured. CareerAlign AI
            strictly prohibits fabricating employers, certifications, skills, or metrics.
          </p>
          <label className="flex items-center gap-2 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => handleConsentChange(e.target.checked)}
            />
            I confirm I am using synthetic test data (or consent to external AI processing).
          </label>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Optimization Controls</CardTitle>
              <CardDescription>
                Active Resume: {resume?.title || "Loading..."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Optimization Goal</Label>
                <Select value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="tailor_jd">Tailor to Job Description</option>
                  <option value="summary">Improve Professional Summary</option>
                  <option value="objective">Improve Career Objective</option>
                  <option value="bullets">Improve Action Verbs &amp; Bullets</option>
                  <option value="projects">Improve Project Descriptions</option>
                  <option value="skills">Categorize Technical Skills</option>
                  <option value="grammar">Grammar &amp; Clarity</option>
                  <option value="conciseness">Conciseness Pass</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Target Job Description (Optional)</Label>
                <Textarea
                  rows={8}
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                  placeholder="Paste target JD for tailored recommendations..."
                />
              </div>
              <Button className="w-full" onClick={handleOptimize} disabled={loading}>
                <Sparkles className="h-4 w-4" />
                {loading ? "Generating Suggestions..." : "Generate AI Suggestions"}
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Side-by-Side Review</CardTitle>
              <CardDescription>
                Compare original and suggested wording before accepting any change.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {keywords.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold">Relevant Keywords Supported by Your Background:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {keywords.map((kw) => (
                      <Badge key={kw} variant="secondary">
                        {kw}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {suggestions.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)]">
                  No suggestions generated yet. Choose an optimization goal and click
                  &quot;Generate AI Suggestions&quot;.
                </p>
              ) : (
                suggestions.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-[var(--border)] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="capitalize">
                        {item.targetSection}
                      </Badge>
                      {item.status === "accepted" && <Badge variant="success">Accepted</Badge>}
                      {item.status === "rejected" && <Badge variant="secondary">Rejected</Badge>}
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 text-xs">
                      <div className="rounded-md bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3">
                        <div className="font-semibold mb-1 text-red-800 dark:text-red-300">
                          Original
                        </div>
                        <p>{item.originalText}</p>
                      </div>
                      <div className="rounded-md bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-3">
                        <div className="font-semibold mb-1 text-emerald-800 dark:text-emerald-300">
                          Suggested
                        </div>
                        <p>{item.suggestedText}</p>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--muted-foreground)]">
                      <span className="font-semibold">Reason:</span> {item.reason}
                    </p>

                    {item.status === "pending" && (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleAccept(item)}>
                          <Check className="h-3.5 w-3.5" /> Accept Change
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleReject(item.id)}
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
