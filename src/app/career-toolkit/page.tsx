"use client";

import * as React from "react";
import { toast } from "sonner";
import { Calculator, GitCompare, Github, GraduationCap, Mail, Route } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { analyzeResumeAts } from "@/lib/ats/engine";
import {
  buildLearningRoadmap,
  compareResumeAcrossJobs,
  generateApplicationEmail,
  generateFollowUpEmail,
  generateProfessionalBio,
  VERIFIED_CGPA_FORMULAS,
} from "@/lib/career/toolkit";
import { getActiveResume, saveResume, type StoredResume } from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";

export default function CareerToolkitPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Career Toolkit">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading toolkit...</div>
      </AppShell>
    );
  }
  return <CareerToolkitContent />;
}

function CareerToolkitContent() {
  const [resume, setResume] = React.useState<StoredResume>(() => getActiveResume());
  const [jd1, setJd1] = React.useState("");
  const [jd2, setJd2] = React.useState("");
  const [company, setCompany] = React.useState("Acme Cloud");
  const [role, setRole] = React.useState("Full-Stack Engineer");
  const [emailOut, setEmailOut] = React.useState("");
  const [bioOut, setBioOut] = React.useState("");

  // CGPA
  const [cgpa, setCgpa] = React.useState("8.5");
  const [formulaId, setFormulaId] = React.useState("cbse");

  // GitHub import
  const [ghUser, setGhUser] = React.useState("");
  const [ghRepos, setGhRepos] = React.useState<
    Array<{ id: number; name: string; description: string | null; html_url: string; language: string | null }>
  >([]);
  const [ghLoading, setGhLoading] = React.useState(false);

  // Career gap
  const [gapReason, setGapReason] = React.useState("upskilling");

  const gapReport = jd1.trim().length > 20 ? analyzeResumeAts(resume.data, jd1) : null;
  const roadmap = gapReport
    ? buildLearningRoadmap([
        ...gapReport.requiredSkillsMissing,
        ...gapReport.preferredSkillsMissing,
      ])
    : [];

  const comparison = compareResumeAcrossJobs(resume.data, [
    { label: "Job A", jdText: jd1 },
    { label: "Job B", jdText: jd2 },
  ]);

  const selectedFormula =
    VERIFIED_CGPA_FORMULAS.find((f) => f.id === formulaId) ?? VERIFIED_CGPA_FORMULAS[0];
  const numericCgpa = Number(cgpa);
  const convertedPct =
    !Number.isNaN(numericCgpa) && numericCgpa >= 0 && numericCgpa <= 10
      ? selectedFormula.convert(numericCgpa)
      : null;

  const handleFetchGithub = async () => {
    if (!ghUser.trim()) return;
    setGhLoading(true);
    try {
      const res = await fetch(
        `https://api.github.com/users/${encodeURIComponent(ghUser.trim())}/repos?sort=updated&per_page=6`
      );
      if (!res.ok) {
        toast.error("GitHub user not found or API rate-limited.");
        return;
      }
      const repos = await res.json();
      setGhRepos(repos);
      toast.success(`Fetched ${repos.length} public repositories.`);
    } catch {
      toast.error("Failed to fetch GitHub repositories.");
    } finally {
      setGhLoading(false);
    }
  };

  const handleImportRepo = (repo: (typeof ghRepos)[number]) => {
    const updatedData = structuredClone(resume.data);
    updatedData.personalProjects.push({
      id: `gh-${repo.id}`,
      title: repo.name,
      role: "Author",
      techStack: repo.language ? [repo.language] : [],
      startDate: "",
      endDate: "",
      url: "",
      repoUrl: repo.html_url,
      bullets: [repo.description || `Open-source repository ${repo.name}.`],
    });
    const saved = saveResume({ ...resume, data: updatedData });
    setResume(saved);
    toast.success(`Imported ${repo.name} into Personal Projects.`);
  };

  const gapTemplates: Record<string, string> = {
    upskilling:
      "Dedicated full-time study period to complete structured coursework in data structures, TypeScript, and cloud-native architecture, resulting in hands-on portfolio projects.",
    exam:
      "Prepared for competitive graduate/engineering entrance examinations while maintaining foundational technical practice.",
    health_family:
      "Took a planned personal/family leave; now fully available and focused on contributing to engineering teams.",
  };

  return (
    <AppShell title="Career Toolkit & Student Suite">
      <div className="space-y-6">
        {/* Skill Gap, Eligibility & Multi-Job Comparison */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitCompare className="h-4 w-4" /> Skill Gap, Eligibility &amp; Multi-Job Comparison
            </CardTitle>
            <CardDescription>
              Paste 1 or 2 job descriptions to compare eligibility, missing skills, and a learning roadmap.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Job Description A</Label>
                <Textarea
                  rows={5}
                  value={jd1}
                  onChange={(e) => setJd1(e.target.value)}
                  placeholder="Paste primary job description..."
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Job Description B (For Multi-Job Comparison)</Label>
                <Textarea
                  rows={5}
                  value={jd2}
                  onChange={(e) => setJd2(e.target.value)}
                  placeholder="Paste second job description to compare fit..."
                />
              </div>
            </div>

            {comparison.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                {comparison.map((c) => (
                  <div key={c.label} className="rounded border border-[var(--border)] p-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-semibold">
                      <span>{c.label}</span>
                      <Badge variant={c.overallScore >= 75 ? "success" : "warning"}>
                        Est. Match: {c.overallScore}/100
                      </Badge>
                    </div>
                    <div>
                      JD Match: {c.jdMatchingScore}% • Eligibility Estimate: {c.jobEligibilityScore}%
                    </div>
                    <div>
                      Missing Mandatory Skills:{" "}
                      {c.missingMandatory.length ? c.missingMandatory.join(", ") : "None"}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {roadmap.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <Route className="h-3.5 w-3.5" /> Personalized Learning Roadmap for Missing Skills
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {roadmap.map((step) => (
                    <div key={step.week} className="rounded border border-[var(--border)] p-2.5 text-xs">
                      <div className="font-semibold">
                        {step.week}: {step.skill}
                      </div>
                      <div className="text-[var(--muted-foreground)] mt-0.5">{step.action}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Emails & Bio */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Mail className="h-4 w-4" /> Application, Follow-Up &amp; Bio Generators
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" />
                <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEmailOut(generateApplicationEmail(resume.data, company, role))}
                >
                  Application Email
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEmailOut(generateFollowUpEmail(resume.data, company, role))}
                >
                  Interview Follow-Up
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setBioOut(generateProfessionalBio(resume.data, true))}
                >
                  3rd-Person Bio
                </Button>
              </div>
              {emailOut && <Textarea rows={7} value={emailOut} onChange={(e) => setEmailOut(e.target.value)} />}
              {bioOut && <Textarea rows={4} value={bioOut} onChange={(e) => setBioOut(e.target.value)} />}
            </CardContent>
          </Card>

          {/* GitHub Import & CGPA + Gap Assistance */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Github className="h-4 w-4" /> GitHub Public Project Import
                </CardTitle>
                <CardDescription>
                  Import public repositories directly into your resume&apos;s Personal Projects.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    value={ghUser}
                    onChange={(e) => setGhUser(e.target.value)}
                    placeholder="GitHub username (e.g. vercel)"
                  />
                  <Button size="sm" onClick={handleFetchGithub} disabled={ghLoading}>
                    {ghLoading ? "Loading..." : "Fetch Repos"}
                  </Button>
                </div>
                {ghRepos.map((repo) => (
                  <div
                    key={repo.id}
                    className="flex items-center justify-between rounded border border-[var(--border)] p-2 text-xs"
                  >
                    <div className="truncate pr-2">
                      <span className="font-semibold">{repo.name}</span>{" "}
                      {repo.language && <Badge variant="secondary">{repo.language}</Badge>}
                    </div>
                    <Button size="sm" variant="outline" onClick={() => handleImportRepo(repo)}>
                      Import
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Calculator className="h-4 w-4" /> Verified CGPA Converter &amp; Gap Helper
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    value={cgpa}
                    onChange={(e) => setCgpa(e.target.value)}
                  />
                  <Select
                    className="col-span-2"
                    value={formulaId}
                    onChange={(e) => setFormulaId(e.target.value)}
                  >
                    {VERIFIED_CGPA_FORMULAS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.university}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  Formula: <code>{selectedFormula.formulaLabel}</code> →{" "}
                  <strong>
                    {convertedPct !== null ? `${convertedPct}%` : "Enter CGPA between 0 and 10"}
                  </strong>
                </div>

                <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                  <div className="font-semibold flex items-center gap-1">
                    <GraduationCap className="h-3.5 w-3.5" /> Career Gap Explanation Assistance
                  </div>
                  <Select value={gapReason} onChange={(e) => setGapReason(e.target.value)}>
                    <option value="upskilling">Full-time Upskilling &amp; Projects</option>
                    <option value="exam">Competitive Exam Preparation</option>
                    <option value="health_family">Personal / Family Leave</option>
                  </Select>
                  <p className="rounded bg-[var(--secondary)] p-2 text-[var(--muted-foreground)]">
                    {gapTemplates[gapReason]}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
