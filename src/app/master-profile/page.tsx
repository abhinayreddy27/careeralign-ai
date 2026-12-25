"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Link2, RefreshCw, Save, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  applyMasterProfileToResume,
  detectMasterProfileChanges,
  type MasterProfile,
} from "@/lib/schema/master-profile";
import {
  getActiveResume,
  getMasterProfile,
  listResumes,
  saveMasterProfile,
  saveResume,
  setActiveResumeId,
  type StoredResume,
} from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { upsertMasterProfileToCloud, upsertResumeToCloud } from "@/lib/store/supabase-sync";

export default function MasterProfilePage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Master Candidate Profile">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading master profile...</div>
      </AppShell>
    );
  }
  return <MasterProfileContent />;
}

function MasterProfileContent() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<MasterProfile>(() => getMasterProfile());
  const [resumes] = React.useState<StoredResume[]>(() => listResumes());
  const [activeResume] = React.useState<StoredResume>(() => getActiveResume());

  const pendingChanges = activeResume
    ? detectMasterProfileChanges(profile, activeResume.data)
    : [];

  const handleSaveProfile = async () => {
    const saved = saveMasterProfile(profile);
    setProfile(saved);
    const cloudRes = await upsertMasterProfileToCloud(saved);
    if (!cloudRes.ok) {
      toast.error(`Cloud save failed: ${cloudRes.error}`);
      return;
    }
    toast.success(`Master Profile v${saved.version} saved.`);
  };

  const handleCreateTailoredFromProfile = async () => {
    const base = getActiveResume();
    const now = new Date().toISOString();
    const created = saveResume({
      ...base,
      id: crypto.randomUUID(),
      title: `Tailored Resume (${profile.personalInfo.fullName || "Candidate"})`,
      masterProfileId: profile.id,
      data: applyMasterProfileToResume(profile, base.data),
      createdAt: now,
      updatedAt: now,
    });
    const cloudRes = await upsertResumeToCloud(created);
    if (!cloudRes.ok) {
      toast.error(`Cloud save failed: ${cloudRes.error}`);
      return;
    }
    setActiveResumeId(created.id);
    toast.success("Created tailored resume linked to your Master Profile.");
    router.push("/builder");
  };

  const handleApproveImportFromActive = async () => {
    if (!activeResume) return;
    const saved = saveMasterProfile({
      ...profile,
      personalInfo: structuredClone(activeResume.data.personalInfo),
      summary: activeResume.data.summary,
      objective: activeResume.data.objective,
      education: structuredClone(activeResume.data.education),
      experience: structuredClone(activeResume.data.experience),
      internships: structuredClone(activeResume.data.internships),
      technicalSkills: structuredClone(activeResume.data.technicalSkills),
      softSkills: [...activeResume.data.softSkills],
      certifications: structuredClone(activeResume.data.certifications),
      academicProjects: structuredClone(activeResume.data.academicProjects),
      personalProjects: structuredClone(activeResume.data.personalProjects),
      achievements: structuredClone(activeResume.data.achievements),
      publications: structuredClone(activeResume.data.publications),
      languages: structuredClone(activeResume.data.languages),
      volunteering: structuredClone(activeResume.data.volunteering),
      memberships: structuredClone(activeResume.data.memberships),
      links: structuredClone(activeResume.data.links),
      customSections: structuredClone(activeResume.data.customSections),
      factSources: [
        {
          section: "full_resume_merge",
          source: "resume_sync",
          verificationStatus: "confirmed",
          approvedAt: new Date().toISOString(),
          note: `Approved sync from "${activeResume.title}"`,
        },
        ...(profile.factSources || []).slice(0, 19),
      ],
    });
    setProfile(saved);
    const cloudRes = await upsertMasterProfileToCloud(saved);
    if (!cloudRes.ok) {
      toast.error(`Cloud update failed: ${cloudRes.error}`);
      return;
    }
    toast.success("Approved and updated Master Profile facts.");
  };

  return (
    <AppShell
      title="Master Candidate Profile"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleCreateTailoredFromProfile}>
            <Link2 className="h-4 w-4" /> Create Tailored Resume
          </Button>
          <Button size="sm" onClick={handleSaveProfile}>
            <Save className="h-4 w-4" /> Save Verified Profile
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="rounded-md border border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30 p-3 text-xs flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Single Source of Truth (v{profile.version}): Verified facts stored here are never
          overwritten automatically. Tailored resumes can reference this profile while keeping
          original facts intact.
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Verified Personal &amp; Core Facts</CardTitle>
              <CardDescription>
                Education ({profile.education.length}), Experience ({profile.experience.length}),
                Internships ({profile.internships.length}), Projects (
                {profile.academicProjects.length + profile.personalProjects.length}), Certifications (
                {profile.certifications.length})
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["fullName", "Full Name"],
                  ["headline", "Headline"],
                  ["email", "Verified Email"],
                  ["phone", "Phone"],
                  ["location", "Location"],
                  ["linkedin", "LinkedIn"],
                  ["github", "GitHub"],
                  ["portfolio", "Portfolio"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <Label className="text-xs">{label}</Label>
                  <Input
                    value={profile.personalInfo[field]}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        personalInfo: {
                          ...profile.personalInfo,
                          [field]: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="lg:col-span-5 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Career Preferences &amp; Eligibility</CardTitle>
                <CardDescription>
                  Used honestly by the Application Readiness Checker before tailoring.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="space-y-1">
                  <Label className="text-xs">Work Authorization / Visa Status</Label>
                  <Input
                    placeholder="e.g., Authorized to work in India / US Citizen"
                    value={profile.careerPreferences?.workAuthorization ?? ""}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        careerPreferences: {
                          ...profile.careerPreferences,
                          workAuthorization: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Preferred Locations (comma-separated)</Label>
                  <Input
                    placeholder="Bengaluru, Hyderabad, Remote"
                    value={(profile.careerPreferences?.preferredLocations || []).join(", ")}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        careerPreferences: {
                          ...profile.careerPreferences,
                          preferredLocations: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Active Backlogs</Label>
                    <select
                      className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 text-xs"
                      value={profile.careerPreferences?.activeBacklogs ?? "not_applicable"}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          careerPreferences: {
                            ...profile.careerPreferences,
                            activeBacklogs: e.target.value as "none" | "has_backlogs" | "not_applicable",
                          },
                        })
                      }
                    >
                      <option value="not_applicable">Not Applicable</option>
                      <option value="none">No Active Backlogs</option>
                      <option value="has_backlogs">Has Active Backlogs</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Work Arrangement</Label>
                    <select
                      className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-2 text-xs"
                      value={profile.careerPreferences?.workArrangement ?? "any"}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          careerPreferences: {
                            ...profile.careerPreferences,
                            workArrangement: e.target.value as "any" | "remote" | "hybrid" | "onsite",
                          },
                        })
                      }
                    >
                      <option value="any">Any</option>
                      <option value="remote">Remote</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="onsite">On-site</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Approval Gate: Sync from Active Resume</CardTitle>
                <CardDescription>
                  Active resume: {activeResume?.title || "None"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {pendingChanges.length === 0 ? (
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" /> Active resume matches Master Profile
                    core counts.
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      {pendingChanges.map((ch) => (
                        <div
                          key={ch.field}
                          className="rounded border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 p-2"
                        >
                          <div className="font-semibold">{ch.field}</div>
                          <div>Master: {ch.currentValue}</div>
                          <div>Active Resume: {ch.proposedValue}</div>
                        </div>
                      ))}
                    </div>
                    <Button size="sm" onClick={handleApproveImportFromActive}>
                      <RefreshCw className="h-3.5 w-3.5" /> Approve &amp; Update Verified Profile
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Tailored Resumes ({resumes.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {resumes.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded border border-[var(--border)] p-2"
                  >
                    <span className="font-medium truncate">{r.title}</span>
                    <Badge variant={r.masterProfileId === profile.id ? "success" : "outline"}>
                      {r.masterProfileId === profile.id ? "Linked" : "Standalone"}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
