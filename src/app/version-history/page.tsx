"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { History, RotateCcw } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  listResumes,
  listVersions,
  saveResume,
  setActiveResumeId,
  type StoredResume,
  type StoredResumeVersion,
} from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { upsertResumeToCloud } from "@/lib/store/supabase-sync";
import { formatDate } from "@/lib/utils";

export default function VersionHistoryPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Resume Version History">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading version history...</div>
      </AppShell>
    );
  }
  return <VersionHistoryContent />;
}

function VersionHistoryContent() {
  const router = useRouter();
  const [versions] = React.useState<StoredResumeVersion[]>(() => listVersions());
  const [resumes] = React.useState<StoredResume[]>(() => listResumes());
  const [compareVersion, setCompareVersion] = React.useState<StoredResumeVersion | null>(null);

  const handleRestore = async (ver: StoredResumeVersion) => {
    const target = resumes.find((r) => r.id === ver.resumeId);
    if (!target) {
      toast.error("Parent resume no longer exists.");
      return;
    }
    const saved = saveResume({
      ...target,
      templateId: ver.templateId,
      data: ver.data,
    });
    const cloudRes = await upsertResumeToCloud(saved);
    if (!cloudRes.ok) {
      toast.error(`Cloud restore failed: ${cloudRes.error}`);
      return;
    }
    setActiveResumeId(target.id);
    toast.success(`Restored snapshot v${ver.versionNumber}.`);
    router.push("/builder");
  };

  return (
    <AppShell title="Resume Version History">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-4 w-4" /> Saved Snapshots
          </CardTitle>
          <CardDescription>
            Create snapshots from the Visual Resume Builder to track tailoring iterations and restore any previous version.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {versions.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              No snapshots saved yet. Open the Resume Builder and click &quot;Save Version&quot;.
            </p>
          ) : (
            versions.map((v) => {
              const parent = resumes.find((r) => r.id === v.resumeId);
              return (
                <div
                  key={v.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-[var(--border)] p-3"
                >
                  <div>
                    <div className="flex items-center gap-2 font-medium text-sm">
                      <span>{parent?.title || "Resume"}</span>
                      <Badge variant="secondary">v{v.versionNumber}</Badge>
                      <span className="text-xs text-[var(--muted-foreground)]">{v.label}</span>
                    </div>
                    <div className="text-xs text-[var(--muted-foreground)] mt-0.5">
                      Template: {v.templateId} • Saved {formatDate(v.createdAt)}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setCompareVersion(v)}
                    >
                      Compare
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleRestore(v)}>
                      <RotateCcw className="h-3.5 w-3.5" /> Restore Version
                    </Button>
                  </div>
                </div>
              );
            })
          )}

          {compareVersion && (
            <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--secondary)] p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold">
                  Comparing Snapshot v{compareVersion.versionNumber} vs Current Resume
                </span>
                <Button size="sm" variant="ghost" onClick={() => setCompareVersion(null)}>
                  Close
                </Button>
              </div>
              {(() => {
                const current = resumes.find((r) => r.id === compareVersion.resumeId);
                if (!current) return <div>Parent resume not found.</div>;
                return (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded border border-[var(--border)] bg-[var(--card)] p-2.5 space-y-1">
                      <div className="font-semibold">Snapshot v{compareVersion.versionNumber}</div>
                      <div>Template: {compareVersion.templateId}</div>
                      <div>Experience entries: {compareVersion.data.experience.length}</div>
                      <div>Skill categories: {compareVersion.data.technicalSkills.length}</div>
                      <div>Summary length: {compareVersion.data.summary.length} chars</div>
                    </div>
                    <div className="rounded border border-[var(--border)] bg-[var(--card)] p-2.5 space-y-1">
                      <div className="font-semibold">Current Saved</div>
                      <div>Template: {current.templateId}</div>
                      <div>Experience entries: {current.data.experience.length}</div>
                      <div>Skill categories: {current.data.technicalSkills.length}</div>
                      <div>Summary length: {current.data.summary.length} chars</div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
