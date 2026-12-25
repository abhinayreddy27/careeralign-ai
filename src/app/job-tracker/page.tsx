"use client";

import * as React from "react";
import { toast } from "sonner";
import { Download, Kanban, Plus, Table as TableIcon, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  listApplications,
  listResumes,
  saveApplications,
  type StoredJobApplication,
  type StoredResume,
} from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import {
  deleteJobApplicationInCloud,
  upsertJobApplicationToCloud,
} from "@/lib/store/supabase-sync";

const STATUSES: Array<{ value: StoredJobApplication["status"]; label: string }> = [
  { value: "interested", label: "Interested" },
  { value: "preparing", label: "Preparing" },
  { value: "applied", label: "Applied" },
  { value: "screening", label: "Screening" },
  { value: "interview_scheduled", label: "Interview Scheduled" },
  { value: "offer_received", label: "Offer Received" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
];

export default function JobTrackerPage() {
  const hydrated = useIsHydrated();
  if (!hydrated) {
    return (
      <AppShell title="Job Application Tracker">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading job tracker...</div>
      </AppShell>
    );
  }
  return <JobTrackerContent />;
}

function JobTrackerContent() {
  const [apps, setApps] = React.useState<StoredJobApplication[]>(() => listApplications());
  const [resumes] = React.useState<StoredResume[]>(() => listResumes());
  const [view, setView] = React.useState<"table" | "kanban">("table");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");

  const [company, setCompany] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [applicationUrl, setApplicationUrl] = React.useState("");
  const [resumeId, setResumeId] = React.useState(() => listResumes()[0]?.id ?? "");
  const [notes, setNotes] = React.useState("");

  const persist = (next: StoredJobApplication[]) => {
    setApps(next);
    saveApplications(next);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !jobTitle.trim()) {
      toast.error("Company and Job Title are required.");
      return;
    }
    const usedResume = resumes.find((r) => r.id === resumeId);
    const entry: StoredJobApplication = {
      id: crypto.randomUUID(),
      company: company.trim(),
      jobTitle: jobTitle.trim(),
      jobDescription: "",
      applicationUrl: applicationUrl.trim(),
      applicationDate: new Date().toISOString().slice(0, 10),
      resumeId,
      resumeTitle: usedResume?.title || "Default Resume",
      notes: notes.trim(),
      status: "applied",
      updatedAt: new Date().toISOString(),
    };
    persist([entry, ...apps]);
    const cloudRes = await upsertJobApplicationToCloud(entry);
    if (!cloudRes.ok) {
      toast.error(`Cloud save failed: ${cloudRes.error}`);
      return;
    }
    setCompany("");
    setJobTitle("");
    setApplicationUrl("");
    setNotes("");
    toast.success("Job application added.");
  };

  const updateStatus = async (id: string, status: StoredJobApplication["status"]) => {
    const updatedList = apps.map((a) =>
      a.id === id ? { ...a, status, updatedAt: new Date().toISOString() } : a
    );
    persist(updatedList);
    const target = updatedList.find((a) => a.id === id);
    if (target) {
      const cloudRes = await upsertJobApplicationToCloud(target);
      if (!cloudRes.ok) toast.error(`Cloud status update failed: ${cloudRes.error}`);
    }
  };

  const exportCsv = () => {
    const header = "Company,Job Title,Status,Application Date,Resume Used,URL,Notes\n";
    const rows = apps
      .map((a) =>
        [a.company, a.jobTitle, a.status, a.applicationDate, a.resumeTitle, a.applicationUrl, a.notes]
          .map((v) => `"${(v || "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "careeralign_job_applications.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported CSV.");
  };

  const filtered = apps.filter((a) => {
    const matchStatus = statusFilter === "all" || a.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch =
      a.company.toLowerCase().includes(q) || a.jobTitle.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  return (
    <AppShell
      title="Job Application Tracker"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant={view === "table" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("table")}
          >
            <TableIcon className="h-4 w-4" /> Table
          </Button>
          <Button
            variant={view === "kanban" ? "default" : "outline"}
            size="sm"
            onClick={() => setView("kanban")}
          >
            <Kanban className="h-4 w-4" /> Kanban
          </Button>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={apps.length === 0}>
            <Download className="h-4 w-4" /> CSV
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Add Application Form */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Add Job Application</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
              <div className="space-y-1">
                <Label className="text-xs">Company</Label>
                <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Corp" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Job Title</Label>
                <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Backend Engineer" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Resume Used</Label>
                <Select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Application URL</Label>
                <Input value={applicationUrl} onChange={(e) => setApplicationUrl(e.target.value)} placeholder="https://..." />
              </div>
              <Button type="submit">
                <Plus className="h-4 w-4" /> Add Application
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <Input
            placeholder="Search company or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <Select
            className="w-48"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>

        {view === "table" ? (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-[var(--border)] bg-[var(--secondary)] text-xs text-left">
                  <tr>
                    <th className="p-3">Company</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Resume</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-xs text-[var(--muted-foreground)]">
                        No applications tracked yet.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((app) => (
                      <tr key={app.id} className="border-b border-[var(--border)]">
                        <td className="p-3 font-medium">{app.company}</td>
                        <td className="p-3">{app.jobTitle}</td>
                        <td className="p-3 text-xs text-[var(--muted-foreground)]">{app.resumeTitle}</td>
                        <td className="p-3 text-xs">{app.applicationDate}</td>
                        <td className="p-3">
                          <Select
                            className="h-8 text-xs w-40"
                            value={app.status}
                            onChange={(e) =>
                              updateStatus(app.id, e.target.value as StoredJobApplication["status"])
                            }
                          >
                            {STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>
                                {s.label}
                              </option>
                            ))}
                          </Select>
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-600"
                            onClick={async () => {
                              persist(apps.filter((a) => a.id !== app.id));
                              const cloudRes = await deleteJobApplicationInCloud(app.id);
                              if (!cloudRes.ok) toast.error(`Cloud delete failed: ${cloudRes.error}`);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
            {STATUSES.map((col) => {
              const items = filtered.filter((a) => a.status === col.value);
              return (
                <Card key={col.value}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs uppercase flex items-center justify-between">
                      <span>{col.label}</span>
                      <Badge variant="secondary">{items.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded border border-[var(--border)] bg-[var(--secondary)] p-2.5 text-xs space-y-1.5"
                      >
                        <div className="font-semibold">{item.company}</div>
                        <div className="text-[var(--muted-foreground)]">{item.jobTitle}</div>
                        <Select
                          className="h-7 text-[11px]"
                          value={item.status}
                          onChange={(e) =>
                            updateStatus(item.id, e.target.value as StoredJobApplication["status"])
                          }
                        >
                          {STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </Select>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
