"use client";

import * as React from "react";
import { toast } from "sonner";
import { Linkedin, Sparkles } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveResume } from "@/lib/store/workspace-store";

interface LinkedInSuggestions {
  headlineSuggestions: string[];
  aboutSuggestion: string;
  experienceRecommendations: string[];
  skillsRecommendations: string[];
}

export default function LinkedInOptimizerPage() {
  const [headline, setHeadline] = React.useState("");
  const [about, setAbout] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<LinkedInSuggestions | null>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const active = getActiveResume();
      const res = await fetch("/api/ai/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "linkedin",
          resume: active.data,
          currentHeadline: headline,
          currentAbout: about,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const active = getActiveResume();
        const skills = active.data.technicalSkills.flatMap((c) => c.items).slice(0, 6);
        const primaryExp = active.data.experience[0] || active.data.internships[0];
        setResult({
          headlineSuggestions: [
            `${active.data.personalInfo.headline || "Software Engineer"} | ${skills.slice(0, 3).join(" • ") || "Problem Solving"}`,
            `${primaryExp ? primaryExp.role : "Aspiring Engineer"} — Building with ${skills.slice(0, 2).join(" & ") || "Modern Tech"}`,
          ],
          aboutSuggestion:
            active.data.summary ||
            active.data.objective ||
            `Grounded professional profile featuring verified skills in ${skills.join(", ") || "your field"}.`,
          experienceRecommendations: [
            "Mirror factual project scope and verified metrics from your saved resume without adding unverified claims.",
          ],
          skillsRecommendations: skills,
        });
        toast.info(`AI unavailable (${json.error || "quota/config"}); loaded deterministic LinkedIn suggestions.`);
        return;
      }
      setResult(json);
      toast.success("LinkedIn recommendations generated.");
    } catch {
      toast.error("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell title="LinkedIn Profile Optimizer">
      <div className="space-y-6">
        <div className="rounded-md border border-[var(--border)] bg-[var(--secondary)] px-4 py-2.5 text-xs text-[var(--muted-foreground)]">
          Note: CareerAlign AI generates recommendations for you to review and copy manually. It
          never connects to or modifies your external LinkedIn account.
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Your Current LinkedIn Info</CardTitle>
              <CardDescription>
                Combined with your active resume for consistent positioning.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <Label>Current Headline</Label>
                <Input
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. Software Engineer | React & Node.js"
                />
              </div>
              <div className="space-y-1">
                <Label>Current About Section</Label>
                <Textarea
                  rows={8}
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  placeholder="Paste your current LinkedIn About summary..."
                />
              </div>
              <Button className="w-full" onClick={handleAnalyze} disabled={loading}>
                <Sparkles className="h-4 w-4" />
                {loading ? "Analyzing..." : "Generate LinkedIn Recommendations"}
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Linkedin className="h-4 w-4 text-[var(--primary)]" /> Optimization Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!result ? (
                <p className="text-sm text-[var(--muted-foreground)]">
                  Submit your current LinkedIn headline/about to get tailored, truthful suggestions.
                </p>
              ) : (
                <div className="space-y-4 text-sm">
                  <div>
                    <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)] mb-1.5">
                      Headline Options
                    </div>
                    <ul className="space-y-1.5">
                      {result.headlineSuggestions.map((h, i) => (
                        <li key={i} className="rounded border border-[var(--border)] p-2 text-xs">
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)] mb-1.5">
                      Suggested About Section
                    </div>
                    <p className="rounded border border-[var(--border)] bg-[var(--secondary)] p-3 text-xs whitespace-pre-wrap">
                      {result.aboutSuggestion}
                    </p>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)] mb-1.5">
                      Experience &amp; Project Framing
                    </div>
                    <ul className="list-disc pl-5 text-xs space-y-1">
                      {result.experienceRecommendations.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase text-[var(--muted-foreground)] mb-1.5">
                      Recommended Skills to Highlight
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {result.skillsRecommendations.map((s) => (
                        <Badge key={s} variant="secondary">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
