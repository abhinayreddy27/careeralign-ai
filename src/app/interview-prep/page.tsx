"use client";

import * as React from "react";
import { toast } from "sonner";
import { MessageSquare, Save, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getActiveResume,
  listInterviewSessions,
  saveInterviewSessions,
  type StoredInterviewSession,
} from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import {
  deleteInterviewSessionInCloud,
  upsertInterviewSessionToCloud,
} from "@/lib/store/supabase-sync";
import { formatDate } from "@/lib/utils";

export default function InterviewPrepPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Interview Preparation">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading interview prep...</div>
      </AppShell>
    );
  }
  return <InterviewPrepContent />;
}

function InterviewPrepContent() {
  const [title, setTitle] = React.useState("Software Engineer Interview Prep");
  const [focus, setFocus] = React.useState("all");
  const [jd, setJd] = React.useState("");
  const [questions, setQuestions] = React.useState<StoredInterviewSession["questions"]>([]);
  const [notes, setNotes] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sessions, setSessions] = React.useState<StoredInterviewSession[]>(() => listInterviewSessions());

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const active = getActiveResume();
      const res = await fetch("/api/ai/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "interview_prep",
          resume: active.data,
          jobDescription: jd,
          focus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to generate interview questions.");
        return;
      }
      setQuestions(json.questions || []);
      toast.success("Interview preparation questions generated.");
    } catch {
      toast.error("Network error.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSession = async () => {
    if (questions.length === 0) return;
    const session: StoredInterviewSession = {
      id: crypto.randomUUID(),
      title: title || "Interview Prep Session",
      questions,
      notes,
      createdAt: new Date().toISOString(),
    };
    const next = [session, ...sessions];
    setSessions(next);
    saveInterviewSessions(next);
    const cloudRes = await upsertInterviewSessionToCloud(session);
    if (!cloudRes.ok) {
      toast.error(`Cloud save failed: ${cloudRes.error}`);
      return;
    }
    toast.success("Interview session saved.");
  };

  return (
    <AppShell title="Interview Preparation">
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Generate Questions</CardTitle>
            <CardDescription>
              Tailored to your resume projects, experience, and target JD with STAR guidance.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Session Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Question Focus</Label>
              <Select value={focus} onChange={(e) => setFocus(e.target.value)}>
                <option value="all">All (HR, Technical, Project, Behavioral)</option>
                <option value="hr">HR &amp; Screening</option>
                <option value="technical">Technical</option>
                <option value="project">Resume &amp; Project Deep-Dive</option>
                <option value="behavioral">Behavioral (STAR)</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Target Job Description (Optional)</Label>
              <Textarea rows={6} value={jd} onChange={(e) => setJd(e.target.value)} />
            </div>
            <Button className="w-full" onClick={handleGenerate} disabled={loading}>
              <Sparkles className="h-4 w-4" />
              {loading ? "Generating..." : "Generate Questions"}
            </Button>
          </CardContent>
        </Card>

        <div className="lg:col-span-8 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Questions &amp; STAR Frameworks</CardTitle>
                <CardDescription>Practice structured answers grounded in your actual work.</CardDescription>
              </div>
              <Button size="sm" onClick={handleSaveSession} disabled={questions.length === 0}>
                <Save className="h-4 w-4" /> Save Session
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {questions.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)]">
                  Generate interview questions to see HR, technical, project, and STAR guidance here.
                </p>
              ) : (
                questions.map((q, idx) => (
                  <div key={idx} className="rounded-md border border-[var(--border)] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary">{q.category}</Badge>
                    </div>
                    <div className="font-medium text-sm">{q.question}</div>
                    <div className="text-xs text-[var(--muted-foreground)]">
                      <strong>Answer Framework:</strong> {q.framework}
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)]">
                      <strong>STAR Guidance:</strong> {q.starTip}
                    </div>
                  </div>
                ))
              )}

              <div className="space-y-1">
                <Label className="text-xs">Personal Practice Notes</Label>
                <Textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Jot down your STAR stories..."
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <MessageSquare className="h-4 w-4" /> Saved Sessions ({sessions.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded border border-[var(--border)] p-2.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setTitle(s.title);
                      setQuestions(s.questions);
                      setNotes(s.notes);
                    }}
                    className="text-left cursor-pointer hover:underline"
                  >
                    <span className="font-medium">{s.title}</span> • {s.questions.length} questions ({formatDate(s.createdAt)})
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-red-600"
                    onClick={async () => {
                      const next = sessions.filter((x) => x.id !== s.id);
                      setSessions(next);
                      saveInterviewSessions(next);
                      const cloudRes = await deleteInterviewSessionInCloud(s.id);
                      if (!cloudRes.ok) toast.error(`Cloud delete failed: ${cloudRes.error}`);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
