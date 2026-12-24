"use client";

import * as React from "react";
import { toast } from "sonner";
import { Download, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  clearAllWorkspaceData,
  getMasterProfile,
  getPreferences,
  listApplications,
  listAtsHistory,
  listCoverLetters,
  listInterviewSessions,
  listLatexHistory,
  listResumes,
  listVersions,
  savePreferences,
  type UserPreferences,
} from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";

export default function SettingsPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Settings & Data Privacy">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading settings...</div>
      </AppShell>
    );
  }
  return <SettingsContent />;
}

function SettingsContent() {
  const [prefs, setPrefs] = React.useState<UserPreferences>(() => getPreferences());

  const update = (patch: Partial<UserPreferences>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePreferences(next);
    toast.success("Settings saved.");
  };

  const handleExportAllData = async () => {
    let cloudBundle: Record<string, unknown> | null = null;
    try {
      const res = await fetch("/api/account/export");
      if (res.ok) cloudBundle = await res.json();
    } catch {
      // ignore if offline
    }
    const bundle = {
      exportedAt: new Date().toISOString(),
      preferences: prefs,
      masterProfile: getMasterProfile(),
      resumes: listResumes(true),
      resumeVersions: listVersions(),
      latexCompileHistory: listLatexHistory(),
      atsHistory: listAtsHistory(),
      coverLetters: listCoverLetters(),
      interviewSessions: listInterviewSessions(),
      applications: listApplications(),
      cloudData: cloudBundle,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "careeralign_my_data_export.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded complete workspace & account data.");
  };

  const handleDeleteAll = async () => {
    if (!window.confirm("Delete your account data, resumes, versions, and history? This cannot be undone.")) {
      return;
    }
    try {
      await fetch("/api/account/delete", { method: "DELETE" });
    } catch {
      // continue local cleanup
    }
    clearAllWorkspaceData();
    toast.success("Workspace and account data deleted.");
  };

  return (
    <AppShell title="Settings & Data Privacy">
      <div className="space-y-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Document &amp; AI Preferences</CardTitle>
            <CardDescription>Configure defaults and external AI privacy consent.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Default Paper Size</Label>
              <Select
                className="w-44"
                value={prefs.defaultPaperSize}
                onChange={(e) =>
                  update({ defaultPaperSize: e.target.value as "letter" | "a4" })
                }
              >
                <option value="letter">US Letter</option>
                <option value="a4">A4</option>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">Autosave</div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  Automatically persist resume edits while typing
                </div>
              </div>
              <Switch
                checked={prefs.autoSaveEnabled}
                onCheckedChange={(v) => update({ autoSaveEnabled: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium">External AI Provider Consent</div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  Allow sending resume text to Google Gemini API when requested
                </div>
              </div>
              <Switch
                checked={prefs.aiDataConsent}
                onCheckedChange={(v) => update({ aiDataConsent: v })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data Ownership &amp; Deletion</CardTitle>
            <CardDescription>
              Download a full JSON archive of your data or permanently erase it.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleExportAllData}>
              <Download className="h-4 w-4" /> Download My Data (JSON)
            </Button>
            <Button variant="destructive" onClick={handleDeleteAll}>
              <Trash2 className="h-4 w-4" /> Delete All Workspace Data
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
