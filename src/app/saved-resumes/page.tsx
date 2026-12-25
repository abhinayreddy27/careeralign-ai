"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, FileEdit, FileText, Plus, RotateCcw, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  deleteResume,
  duplicateResume,
  listResumes,
  listTrashedResumes,
  permanentlyDeleteResume,
  restoreResume,
  saveResume,
  setActiveResumeId,
  type StoredResume,
} from "@/lib/store/workspace-store";
import { createEmptyResume } from "@/lib/schema/resume";
import {
  permanentlyDeleteResumeInCloud,
  softDeleteResumeInCloud,
  upsertResumeToCloud,
} from "@/lib/store/supabase-sync";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { formatDate } from "@/lib/utils";

export default function SavedResumesPage() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();
  if (!hydrated) {
    return (
      <AppShell title="Saved Resumes">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading saved resumes...</div>
      </AppShell>
    );
  }
  return <SavedResumesContent key={workspaceEpoch} />;
}

function SavedResumesContent() {
  const router = useRouter();
  const [resumes, setResumes] = React.useState<StoredResume[]>(() => listResumes());
  const [trashed, setTrashed] = React.useState<StoredResume[]>(() => listTrashedResumes());

  const reload = () => {
    setResumes(listResumes());
    setTrashed(listTrashedResumes());
  };

  const handleNew = async () => {
    const now = new Date().toISOString();
    const created = saveResume({
      id: crypto.randomUUID(),
      title: "New Resume",
      templateId: "traditional-ats",
      editorMode: "visual",
      data: createEmptyResume(false),
      completenessScore: 0,
      createdAt: now,
      updatedAt: now,
    });
    const cloudRes = await upsertResumeToCloud(created);
    if (!cloudRes.ok) {
      toast.error(`Cloud save failed: ${cloudRes.error}`);
    }
    setActiveResumeId(created.id);
    router.push("/builder");
  };

  return (
    <AppShell
      title="Saved Resumes"
      actions={
        <Button size="sm" onClick={handleNew}>
          <Plus className="h-4 w-4" /> New Resume
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {resumes.map((r) => (
          <Card key={r.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base truncate">{r.title}</CardTitle>
                <Badge variant={r.completenessScore >= 80 ? "success" : "warning"}>
                  {r.completenessScore}%
                </Badge>
              </div>
              <CardDescription>
                Template: {r.templateId} • Updated {formatDate(r.updatedAt)}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setActiveResumeId(r.id);
                  router.push("/builder");
                }}
              >
                <FileText className="h-3.5 w-3.5" /> Builder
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
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  const copy = duplicateResume(r.id);
                  if (copy) {
                    const cloudRes = await upsertResumeToCloud(copy);
                    if (!cloudRes.ok) {
                      toast.error(`Cloud duplicate failed: ${cloudRes.error}`);
                      return;
                    }
                  }
                  setResumes(listResumes());
                  toast.success("Resume duplicated.");
                }}
              >
                <Copy className="h-3.5 w-3.5" /> Duplicate
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600"
                onClick={async () => {
                  deleteResume(r.id);
                  const cloudRes = await softDeleteResumeInCloud(r.id, new Date().toISOString());
                  if (!cloudRes.ok) {
                    toast.error(`Cloud trash failed: ${cloudRes.error}`);
                    return;
                  }
                  reload();
                  toast.success("Moved resume to Trash (can be restored).");
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Trash
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {trashed.length > 0 && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-sm">Recently Deleted (Soft-Deleted Resumes)</CardTitle>
            <CardDescription>Restore a deleted resume or permanently remove it.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {trashed.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded border border-[var(--border)] p-3 text-sm"
              >
                <div>
                  <div className="font-medium">{t.title}</div>
                  <div className="text-xs text-[var(--muted-foreground)]">
                    Deleted {formatDate(t.deletedAt)}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      restoreResume(t.id);
                      const cloudRes = await softDeleteResumeInCloud(t.id, null);
                      if (!cloudRes.ok) {
                        toast.error(`Cloud restore failed: ${cloudRes.error}`);
                        return;
                      }
                      reload();
                      toast.success("Resume restored.");
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restore
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={async () => {
                      permanentlyDeleteResume(t.id);
                      const cloudRes = await permanentlyDeleteResumeInCloud(t.id);
                      if (!cloudRes.ok) {
                        toast.error(`Cloud delete failed: ${cloudRes.error}`);
                        return;
                      }
                      reload();
                      toast.success("Permanently deleted.");
                    }}
                  >
                    Delete Forever
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
