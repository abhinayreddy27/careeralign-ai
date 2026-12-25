"use client";

import * as React from "react";
import { toast } from "sonner";
import { Download, Mail, Save, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getActiveResume,
  listCoverLetters,
  saveCoverLetters,
  type StoredCoverLetter,
} from "@/lib/store/workspace-store";
import { analyzeResumeAts } from "@/lib/ats/engine";
import { generateTruthfulCoverLetterDraft } from "@/lib/career/toolkit";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import {
  deleteCoverLetterInCloud,
  upsertCoverLetterToCloud,
} from "@/lib/store/supabase-sync";
import { formatDate } from "@/lib/utils";

export default function CoverLetterPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Cover Letter Generator">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading cover letter generator...</div>
      </AppShell>
    );
  }
  return <CoverLetterContent />;
}

function CoverLetterContent() {
  const [companyName, setCompanyName] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [hiringManager, setHiringManager] = React.useState("Hiring Manager");
  const [tone, setTone] = React.useState("professional");
  const [jd, setJd] = React.useState("");
  const [content, setContent] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [history, setHistory] = React.useState<StoredCoverLetter[]>(() => listCoverLetters());

  const handleGenerate = async () => {
    if (!companyName.trim() || !jobTitle.trim()) {
      toast.error("Company name and job title are required.");
      return;
    }
    setLoading(true);
    try {
      const active = getActiveResume();
      const res = await fetch("/api/ai/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "cover_letter",
          resume: active.data,
          companyName,
          jobTitle,
          hiringManager: hiringManager || "Hiring Manager",
          tone,
          jobDescription: jd,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const matched = jd.trim().length > 15 ? analyzeResumeAts(active.data, jd).matchedKeywords : [];
        const fallback = generateTruthfulCoverLetterDraft(
          active.data,
          companyName,
          jobTitle,
          matched
        );
        setContent(fallback);
        toast.info(
          `AI unavailable (${json.error || "quota/config"}); generated truthful template draft from your resume.`
        );
        return;
      }
      setContent(json.content);
      toast.success("Cover letter generated from your truthful resume data.");
    } catch {
      const active = getActiveResume();
      setContent(generateTruthfulCoverLetterDraft(active.data, companyName, jobTitle, []));
      toast.info("Loaded offline truthful cover letter draft.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!content.trim()) return;
    const entry: StoredCoverLetter = {
      id: crypto.randomUUID(),
      companyName: companyName || "Company",
      jobTitle: jobTitle || "Role",
      hiringManager: hiringManager || "Hiring Manager",
      tone,
      content,
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...history];
    setHistory(next);
    saveCoverLetters(next);
    const cloudRes = await upsertCoverLetterToCloud(entry);
    if (!cloudRes.ok) {
      toast.error(`Cloud save failed: ${cloudRes.error}`);
      return;
    }
    toast.success("Cover letter saved to history.");
  };

  const handleExportTxt = () => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(companyName || "cover_letter").replace(/\s+/g, "_")}_cover_letter.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell title="Cover Letter Generator">
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Cover Letter Details</CardTitle>
            <CardDescription>
              Uses only truthful qualifications from your active resume.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Company Name</Label>
              <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Cloud" />
            </div>
            <div className="space-y-1">
              <Label>Job Title</Label>
              <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Full-Stack Engineer" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Hiring Manager</Label>
                <Input value={hiringManager} onChange={(e) => setHiringManager(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Tone</Label>
                <Select value={tone} onChange={(e) => setTone(e.target.value)}>
                  <option value="professional">Professional</option>
                  <option value="enthusiastic">Enthusiastic</option>
                  <option value="concise">Concise</option>
                  <option value="technical">Technical</option>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Job Description (Optional)</Label>
              <Textarea rows={6} value={jd} onChange={(e) => setJd(e.target.value)} />
            </div>
            <Button className="w-full" onClick={handleGenerate} disabled={loading}>
              <Sparkles className="h-4 w-4" />
              {loading ? "Generating..." : "Generate Cover Letter"}
            </Button>
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Editable Preview</CardTitle>
                <CardDescription>Customize before saving or exporting.</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleExportTxt} disabled={!content}>
                  <Download className="h-4 w-4" /> Export
                </Button>
                <Button size="sm" onClick={handleSave} disabled={!content}>
                  <Save className="h-4 w-4" /> Save
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={14}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Generated cover letter will appear here..."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Mail className="h-4 w-4" /> Saved Cover Letters ({history.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {history.length === 0 ? (
                <p className="text-xs text-[var(--muted-foreground)]">No saved cover letters yet.</p>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded border border-[var(--border)] p-2.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCompanyName(item.companyName);
                        setJobTitle(item.jobTitle);
                        setContent(item.content);
                      }}
                      className="text-left cursor-pointer hover:underline"
                    >
                      <span className="font-medium">{item.jobTitle}</span> at {item.companyName} ({formatDate(item.createdAt)})
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-red-600"
                      onClick={async () => {
                        const next = history.filter((h) => h.id !== item.id);
                        setHistory(next);
                        saveCoverLetters(next);
                        const cloudRes = await deleteCoverLetterInCloud(item.id);
                        if (!cloudRes.ok) toast.error(`Cloud delete failed: ${cloudRes.error}`);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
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
