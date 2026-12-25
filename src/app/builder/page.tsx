"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  GraduationCap,
  GripVertical,
  History,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResumePreview } from "@/components/resume/resume-preview";
import {
  calculateResumeCompleteness,
  ResumeData,
  SECTION_LABELS,
  SectionKey,
} from "@/lib/schema/resume";
import { RESUME_TEMPLATES } from "@/lib/templates/registry";
import {
  clearCrashDraft,
  createResumeVersion,
  getActiveResume,
  getCrashDraft,
  getScopedStorageKey,
  saveCrashDraft,
  saveResume,
  saveResumeWithConflictCheck,
  type CrashDraft,
  type StoredResume,
} from "@/lib/store/workspace-store";
import { generatePlainText } from "@/lib/export/text-exporters";
import {
  upsertResumeToCloud,
  upsertVersionToCloud,
} from "@/lib/store/supabase-sync";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { slugifyFilename } from "@/lib/utils";

export default function ResumeBuilderPage() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();
  if (!hydrated) {
    return (
      <AppShell title="Visual Resume Builder">
        <div className="p-8 text-sm text-[var(--muted-foreground)]">Loading builder...</div>
      </AppShell>
    );
  }
  return <ResumeBuilderContent key={workspaceEpoch} />;
}

function ResumeBuilderContent() {
  const [stored, setStored] = React.useState<StoredResume | null>(() => getActiveResume());
  const [data, setData] = React.useState<ResumeData | null>(() => getActiveResume().data);
  const [templateId, setTemplateId] = React.useState(() => getActiveResume().templateId);
  const [title, setTitle] = React.useState(() => getActiveResume().title);
  const [exportFilename, setExportFilename] = React.useState(() =>
    slugifyFilename(getActiveResume().title)
  );
  const [exportFormat, setExportFormat] = React.useState<
    "pdf" | "docx" | "tex" | "zip" | "txt" | "json" | "html" | "md"
  >("pdf");
  const [exporting, setExporting] = React.useState(false);

  const [undoStack, setUndoStack] = React.useState<ResumeData[]>([]);
  const [redoStack, setRedoStack] = React.useState<ResumeData[]>([]);
  const [activeSection, setActiveSection] = React.useState<SectionKey>("personalInfo");
  const [dragIndex, setDragIndex] = React.useState<number | null>(null);
  const [crashDraft, setCrashDraft] = React.useState<CrashDraft | null>(() => {
    const active = getActiveResume();
    const draft = getCrashDraft(active.id);
    return draft && draft.savedAt > active.updatedAt ? draft : null;
  });
  const [tabConflict, setTabConflict] = React.useState(false);

  React.useEffect(() => {
    const scopedResumesKey = getScopedStorageKey("resumes");
    const onStorage = (e: StorageEvent) => {
      if (e.key === scopedResumesKey && stored) {
        setTabConflict(true);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [stored]);

  const updateData = React.useCallback(
    (updater: (prev: ResumeData) => ResumeData) => {
      setData((prev) => {
        if (!prev) return prev;
        setUndoStack((u) => [...u.slice(-29), prev]);
        setRedoStack([]);
        return updater(prev);
      });
    },
    []
  );

  const handleUndo = () => {
    if (undoStack.length === 0 || !data) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, data]);
    setData(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || !data) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, data]);
    setData(next);
  };

  // Autosave + Crash Draft + Multi-Tab Conflict Check
  React.useEffect(() => {
    if (!stored || !data) return;
    saveCrashDraft({
      resumeId: stored.id,
      title,
      templateId,
      data,
      savedAt: new Date().toISOString(),
    });
    const timer = setTimeout(async () => {
      const res = saveResumeWithConflictCheck(
        { ...stored, title, templateId, data },
        stored.revision
      );
      if (res.ok) {
        setStored(res.resume);
        clearCrashDraft(stored.id);
        const cloudRes = await upsertResumeToCloud(res.resume);
        if (!cloudRes.ok) {
          toast.error(`Cloud autosave failed: ${cloudRes.error}`);
        }
      } else {
        setTabConflict(true);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [data, templateId, title]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard shortcuts Ctrl+Z / Ctrl+Y / Ctrl+S
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (stored && data) {
          saveResume({ ...stored, title, templateId, data });
          toast.success("Resume saved.");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stored, data, title, templateId]);

  const handleSnapshot = async () => {
    if (!stored || !data) return;
    const updated = saveResume({ ...stored, title, templateId, data });
    const ver = createResumeVersion(updated, `Manual Snapshot`);
    const cloudRes = await upsertVersionToCloud(ver);
    if (!cloudRes.ok) {
      toast.error(`Cloud snapshot failed: ${cloudRes.error}`);
      return;
    }
    toast.success(`Saved version v${ver.versionNumber}`);
  };

  const handleExport = async () => {
    if (!data) return;
    setExporting(true);
    try {
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format: exportFormat,
          templateId,
          filename: exportFilename || "resume",
          data,
        }),
      });
      if (!res.ok) {
        toast.error("Failed to export document.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slugifyFilename(exportFilename || "resume")}.${exportFormat}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${exportFormat.toUpperCase()} successfully.`);
    } catch {
      toast.error("Export failed.");
    } finally {
      setExporting(false);
    }
  };

  if (!data) {
    return (
      <AppShell title="Resume Builder">
        <div className="p-8 text-sm text-[var(--muted-foreground)]">Loading builder...</div>
      </AppShell>
    );
  }

  const completeness = calculateResumeCompleteness(data);
  const wordCount = generatePlainText(data).split(/\s+/).filter(Boolean).length;
  const exceedsOnePage = data.formatting.pageMode === "one-page" && wordCount > 620;

  const handleAutoPageFit = () => {
    updateData((prev) => ({
      ...prev,
      formatting: {
        ...prev.formatting,
        fontSizePt: wordCount > 520 ? 9 : 9.5,
        lineHeight: wordCount > 520 ? 1.18 : 1.25,
        marginMm: wordCount > 520 ? 10 : 12,
      },
    }));
    toast.success("Applied readable auto-page-fit typography & margin settings.");
  };

  const toggleVisibility = (key: SectionKey) => {
    updateData((prev) => ({
      ...prev,
      hiddenSections: prev.hiddenSections.includes(key)
        ? prev.hiddenSections.filter((s) => s !== key)
        : [...prev.hiddenSections, key],
    }));
  };

  const moveSection = (from: number, to: number) => {
    if (to < 0 || to >= data.sectionOrder.length) return;
    updateData((prev) => {
      const copy = [...prev.sectionOrder];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return { ...prev, sectionOrder: copy };
    });
  };

  return (
    <AppShell
      title="Visual Resume Builder"
      actions={
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            aria-label="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            aria-label="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={handleSnapshot}>
            <History className="h-4 w-4" /> Save Version
          </Button>
          <Button
            size="sm"
            onClick={async () => {
              if (!stored) return;
              const saved = saveResume({ ...stored, title, templateId, data });
              setStored(saved);
              const cloudRes = await upsertResumeToCloud(saved);
              if (!cloudRes.ok) {
                toast.error(`Cloud save failed: ${cloudRes.error}`);
                return;
              }
              toast.success("Saved!");
            }}
          >
            <Save className="h-4 w-4" /> Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {crashDraft && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-3 py-2 text-xs">
            <span>
              Crash recovery draft found from {new Date(crashDraft.savedAt).toLocaleTimeString()}.
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setData(crashDraft.data);
                  setTitle(crashDraft.title);
                  setCrashDraft(null);
                  toast.success("Restored crash recovery draft.");
                }}
              >
                Restore Draft
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (stored) clearCrashDraft(stored.id);
                  setCrashDraft(null);
                }}
              >
                Dismiss
              </Button>
            </div>
          </div>
        )}

        {tabConflict && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40 px-3 py-2 text-xs">
            <span>
              Multi-tab conflict detected: This resume was modified in another browser tab.
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const latest = getActiveResume();
                setStored(latest);
                setData(latest.data);
                setTabConflict(false);
                toast.success("Reloaded latest revision.");
              }}
            >
              Reload Latest
            </Button>
          </div>
        )}

        {exceedsOnePage && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-3 py-2 text-xs">
            <span>
              Page limit warning: {wordCount} words may exceed 1 page. Switch to Multi-page or
              use Auto-Page-Fit.
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={handleAutoPageFit}>
                Auto-Page-Fit
              </Button>
              <Button size="sm" variant="ghost" onClick={() => window.print()}>
                Print Preview
              </Button>
            </div>
          </div>
        )}

        {/* Top Controls Bar */}
        <Card>
          <CardContent className="pt-4 grid gap-3 md:grid-cols-4 lg:grid-cols-6 items-end">
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="resume-title">Resume Title</Label>
              <Input
                id="resume-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="template-select">Template</Label>
              <Select
                id="template-select"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                {RESUME_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="paper-size">Paper Size</Label>
              <Select
                id="paper-size"
                value={data.formatting.paperSize}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    formatting: {
                      ...prev.formatting,
                      paperSize: e.target.value as "letter" | "a4",
                    },
                  }))
                }
              >
                <option value="letter">US Letter (8.5×11&quot;)</option>
                <option value="a4">A4 (210×297mm)</option>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-md border border-[var(--border)] px-3 h-9">
              <span className="text-xs font-medium flex items-center gap-1.5">
                <GraduationCap className="h-3.5 w-3.5" /> Fresher Mode
              </span>
              <Switch
                checked={data.fresherMode}
                onCheckedChange={(checked) =>
                  updateData((prev) => ({ ...prev, fresherMode: checked }))
                }
                aria-label="Toggle Fresher and Student Mode"
              />
            </div>
            <div className="flex items-center justify-between rounded-md border border-[var(--border)] px-3 h-9">
              <span className="text-xs font-medium">Completeness</span>
              <Badge variant={completeness.score >= 80 ? "success" : "warning"}>
                {completeness.score}%
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Export & Formatting Bar */}
        <Card>
          <CardContent className="pt-4 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Font</Label>
                <Select
                  className="w-36 h-8 text-xs"
                  value={data.formatting.fontFamily}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      formatting: {
                        ...prev.formatting,
                        fontFamily: e.target.value as ResumeData["formatting"]["fontFamily"],
                      },
                    }))
                  }
                >
                  <option value="Inter">Inter</option>
                  <option value="Calibri">Calibri</option>
                  <option value="Georgia">Georgia</option>
                  <option value="Times New Roman">Times New Roman</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Size (pt)</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="8.5"
                  max="12"
                  className="w-20 h-8 text-xs"
                  value={data.formatting.fontSizePt}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      formatting: {
                        ...prev.formatting,
                        fontSizePt: Number(e.target.value) || 10,
                      },
                    }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Margin (mm)</Label>
                <Input
                  type="number"
                  min="8"
                  max="25"
                  className="w-20 h-8 text-xs"
                  value={data.formatting.marginMm}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      formatting: {
                        ...prev.formatting,
                        marginMm: Number(e.target.value) || 14,
                      },
                    }))
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Export Filename</Label>
                <Input
                  className="w-40 h-8 text-xs"
                  value={exportFilename}
                  onChange={(e) => setExportFilename(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Format</Label>
                <Select
                  className="w-32 h-8 text-xs"
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value as typeof exportFormat)}
                >
                  <option value="pdf">PDF (.pdf)</option>
                  <option value="docx">Word (.docx)</option>
                  <option value="tex">LaTeX (.tex)</option>
                  <option value="zip">LaTeX ZIP (.zip)</option>
                  <option value="txt">Plain Text (.txt)</option>
                  <option value="json">JSON (.json)</option>
                  <option value="html">HTML (.html)</option>
                  <option value="md">Markdown (.md)</option>
                </Select>
              </div>
              <Button size="sm" onClick={handleExport} disabled={exporting}>
                <Download className="h-3.5 w-3.5" />
                {exporting ? "Exporting..." : "Export"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Main 3-Pane Workspace: Section Navigator | Section Editor | Live Preview */}
        <div className="grid gap-4 lg:grid-cols-12 items-start">
          {/* Left: Drag-and-Drop Section List */}
          <Card className="lg:col-span-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Sections (Drag to Reorder)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 p-2">
              {data.sectionOrder.map((key, idx) => {
                const hidden = data.hiddenSections.includes(key);
                const selected = activeSection === key;
                return (
                  <div
                    key={key}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null && dragIndex !== idx) {
                        moveSection(dragIndex, idx);
                      }
                      setDragIndex(null);
                    }}
                    className={`flex items-center justify-between rounded-md px-2 py-1.5 text-xs border ${
                      selected
                        ? "border-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)]"
                        : "border-transparent hover:bg-[var(--muted)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveSection(key)}
                      className="flex items-center gap-1.5 flex-1 text-left cursor-pointer truncate"
                    >
                      <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--muted-foreground)]" />
                      <span className={hidden ? "line-through opacity-60 truncate" : "truncate"}>
                        {SECTION_LABELS[key]}
                      </span>
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, idx - 1)}
                        className="p-1 hover:bg-[var(--background)] rounded cursor-pointer"
                        aria-label={`Move ${SECTION_LABELS[key]} up`}
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, idx + 1)}
                        className="p-1 hover:bg-[var(--background)] rounded cursor-pointer"
                        aria-label={`Move ${SECTION_LABELS[key]} down`}
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(key)}
                        className="p-1 hover:bg-[var(--background)] rounded cursor-pointer"
                        aria-label={`Toggle ${SECTION_LABELS[key]} visibility`}
                      >
                        {hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Middle: Active Section Form */}
          <Card className="lg:col-span-4">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm">{SECTION_LABELS[activeSection]}</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-7"
                onClick={() =>
                  updateData((prev) => ({
                    ...prev,
                    pageBreakBefore: prev.pageBreakBefore.includes(activeSection)
                      ? prev.pageBreakBefore.filter((s) => s !== activeSection)
                      : [...prev.pageBreakBefore, activeSection],
                  }))
                }
              >
                {data.pageBreakBefore.includes(activeSection)
                  ? "Remove Page Break"
                  : "Add Page Break Before"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeSection === "personalInfo" && (
                <div className="space-y-3">
                  {(
                    [
                      ["fullName", "Full Name"],
                      ["headline", "Professional Headline"],
                      ["email", "Email"],
                      ["phone", "Phone"],
                      ["location", "Location"],
                      ["linkedin", "LinkedIn URL"],
                      ["github", "GitHub URL"],
                      ["portfolio", "Portfolio URL"],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field} className="space-y-1">
                      <Label className="text-xs">{label}</Label>
                      <Input
                        value={data.personalInfo[field]}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            personalInfo: {
                              ...prev.personalInfo,
                              [field]: e.target.value,
                            },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "summary" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Professional Summary</Label>
                  <Textarea
                    rows={5}
                    value={data.summary}
                    onChange={(e) =>
                      updateData((prev) => ({ ...prev, summary: e.target.value }))
                    }
                  />
                </div>
              )}

              {activeSection === "objective" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Career Objective (Ideal for Freshers)</Label>
                  <Textarea
                    rows={4}
                    value={data.objective}
                    onChange={(e) =>
                      updateData((prev) => ({ ...prev, objective: e.target.value }))
                    }
                  />
                </div>
              )}

              {activeSection === "education" && (
                <div className="space-y-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        education: [
                          ...prev.education,
                          {
                            id: `edu-${crypto.randomUUID()}`,
                            institution: "",
                            degree: "",
                            fieldOfStudy: "",
                            location: "",
                            startDate: "",
                            endDate: "",
                            graduationYear: "",
                            completionStatus: "completed",
                            gpa: "",
                            coursework: [],
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Education
                  </Button>
                  {data.education.map((edu, i) => (
                    <div key={edu.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold">Education #{i + 1}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-red-600"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              education: prev.education.filter((x) => x.id !== edu.id),
                            }))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <Input
                        placeholder="Institution"
                        value={edu.institution}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            education: prev.education.map((x) =>
                              x.id === edu.id ? { ...x, institution: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Degree (e.g. B.Tech)"
                          value={edu.degree}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, degree: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="Field of Study"
                          value={edu.fieldOfStudy}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, fieldOfStudy: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          placeholder="Start (2022-08)"
                          value={edu.startDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, startDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="End / Expected"
                          value={edu.endDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, endDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Select
                          value={edu.completionStatus}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id
                                  ? {
                                      ...x,
                                      completionStatus: e.target.value as
                                        | "completed"
                                        | "pursuing"
                                        | "expected",
                                    }
                                  : x
                              ),
                            }))
                          }
                        >
                          <option value="completed">Completed</option>
                          <option value="pursuing">Pursuing</option>
                          <option value="expected">Expected</option>
                        </Select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Graduation Year (e.g. 2026)"
                          value={edu.graduationYear}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, graduationYear: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="GPA / CGPA"
                          value={edu.gpa}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              education: prev.education.map((x) =>
                                x.id === edu.id ? { ...x, gpa: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <Input
                        placeholder="Coursework (comma-separated)"
                        value={edu.coursework.join(", ")}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            education: prev.education.map((x) =>
                              x.id === edu.id
                                ? {
                                    ...x,
                                    coursework: e.target.value
                                      .split(",")
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  }
                                : x
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {(activeSection === "experience" || activeSection === "internships") && (
                <div className="space-y-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        [activeSection]: [
                          ...prev[activeSection],
                          {
                            id: `${activeSection}-${crypto.randomUUID()}`,
                            company: "",
                            role: "",
                            location: "",
                            startDate: "",
                            endDate: "",
                            current: false,
                            bullets: [""],
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add{" "}
                    {activeSection === "experience" ? "Experience" : "Internship"}
                  </Button>
                  {data[activeSection].map((item, i) => (
                    <div key={item.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold">Entry #{i + 1}</span>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title="Duplicate"
                            onClick={() =>
                              updateData((prev) => ({
                                ...prev,
                                [activeSection]: [
                                  ...prev[activeSection],
                                  { ...item, id: `${activeSection}-${crypto.randomUUID()}` },
                                ],
                              }))
                            }
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-600"
                            onClick={() =>
                              updateData((prev) => ({
                                ...prev,
                                [activeSection]: prev[activeSection].filter(
                                  (x) => x.id !== item.id
                                ),
                              }))
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <Input
                        placeholder="Role / Title"
                        value={item.role}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            [activeSection]: prev[activeSection].map((x) =>
                              x.id === item.id ? { ...x, role: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <Input
                        placeholder="Company"
                        value={item.company}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            [activeSection]: prev[activeSection].map((x) =>
                              x.id === item.id ? { ...x, company: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Start Date"
                          value={item.startDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              [activeSection]: prev[activeSection].map((x) =>
                                x.id === item.id ? { ...x, startDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="End Date"
                          value={item.endDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              [activeSection]: prev[activeSection].map((x) =>
                                x.id === item.id ? { ...x, endDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <Textarea
                        rows={4}
                        placeholder="Bullets (one per line)"
                        value={item.bullets.join("\n")}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            [activeSection]: prev[activeSection].map((x) =>
                              x.id === item.id
                                ? { ...x, bullets: e.target.value.split("\n") }
                                : x
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "technicalSkills" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        technicalSkills: [
                          ...prev.technicalSkills,
                          { id: `sk-${crypto.randomUUID()}`, category: "Tools", items: [] },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Skill Category
                  </Button>
                  {data.technicalSkills.map((cat) => (
                    <div key={cat.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Category"
                          value={cat.category}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              technicalSkills: prev.technicalSkills.map((c) =>
                                c.id === cat.id ? { ...c, category: e.target.value } : c
                              ),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600 shrink-0"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              technicalSkills: prev.technicalSkills.filter(
                                (c) => c.id !== cat.id
                              ),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <Input
                        placeholder="Comma-separated skills (e.g. TypeScript, React, Docker)"
                        value={cat.items.join(", ")}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            technicalSkills: prev.technicalSkills.map((c) =>
                              c.id === cat.id
                                ? {
                                    ...c,
                                    items: e.target.value
                                      .split(",")
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  }
                                : c
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {(activeSection === "academicProjects" ||
                activeSection === "personalProjects") && (
                <div className="space-y-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        [activeSection]: [
                          ...prev[activeSection],
                          {
                            id: `proj-${crypto.randomUUID()}`,
                            title: "",
                            role: "",
                            techStack: [],
                            startDate: "",
                            endDate: "",
                            url: "",
                            repoUrl: "",
                            bullets: [""],
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Project
                  </Button>
                  {data[activeSection].map((proj, i) => (
                    <div key={proj.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold">Project #{i + 1}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-red-600"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              [activeSection]: prev[activeSection].filter(
                                (p) => p.id !== proj.id
                              ),
                            }))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <Input
                        placeholder="Project Title"
                        value={proj.title}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            [activeSection]: prev[activeSection].map((p) =>
                              p.id === proj.id ? { ...p, title: e.target.value } : p
                            ),
                          }))
                        }
                      />
                      <Input
                        placeholder="Tech Stack (comma-separated)"
                        value={proj.techStack.join(", ")}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            [activeSection]: prev[activeSection].map((p) =>
                              p.id === proj.id
                                ? {
                                    ...p,
                                    techStack: e.target.value
                                      .split(",")
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  }
                                : p
                            ),
                          }))
                        }
                      />
                      <Textarea
                        rows={3}
                        placeholder="Project bullets (one per line)"
                        value={proj.bullets.join("\n")}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            [activeSection]: prev[activeSection].map((p) =>
                              p.id === proj.id
                                ? { ...p, bullets: e.target.value.split("\n") }
                                : p
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "softSkills" && (
                <div className="space-y-1.5">
                  <Label className="text-xs">Soft Skills (comma-separated)</Label>
                  <Textarea
                    rows={3}
                    value={data.softSkills.join(", ")}
                    onChange={(e) =>
                      updateData((prev) => ({
                        ...prev,
                        softSkills: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                  />
                </div>
              )}

              {activeSection === "certifications" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        certifications: [
                          ...prev.certifications,
                          {
                            id: `cert-${crypto.randomUUID()}`,
                            name: "",
                            issuer: "",
                            issueDate: "",
                            expiryDate: "",
                            credentialId: "",
                            url: "",
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Certification
                  </Button>
                  {data.certifications.map((c) => (
                    <div key={c.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Certification Name"
                          value={c.name}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              certifications: prev.certifications.map((x) =>
                                x.id === c.id ? { ...x, name: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              certifications: prev.certifications.filter((x) => x.id !== c.id),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Issuer"
                          value={c.issuer}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              certifications: prev.certifications.map((x) =>
                                x.id === c.id ? { ...x, issuer: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="Date (2024-03)"
                          value={c.issueDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              certifications: prev.certifications.map((x) =>
                                x.id === c.id ? { ...x, issueDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "achievements" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        achievements: [
                          ...prev.achievements,
                          {
                            id: `ach-${crypto.randomUUID()}`,
                            title: "",
                            issuer: "",
                            date: "",
                            description: "",
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Achievement
                  </Button>
                  {data.achievements.map((a) => (
                    <div key={a.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Achievement Title"
                          value={a.title}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              achievements: prev.achievements.map((x) =>
                                x.id === a.id ? { ...x, title: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              achievements: prev.achievements.filter((x) => x.id !== a.id),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <Input
                        placeholder="Description"
                        value={a.description}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            achievements: prev.achievements.map((x) =>
                              x.id === a.id ? { ...x, description: e.target.value } : x
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "languages" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        languages: [
                          ...prev.languages,
                          { id: `lang-${crypto.randomUUID()}`, language: "", proficiency: "" },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Language
                  </Button>
                  {data.languages.map((l) => (
                    <div key={l.id} className="flex gap-2 items-center">
                      <Input
                        placeholder="Language (e.g. English)"
                        value={l.language}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            languages: prev.languages.map((x) =>
                              x.id === l.id ? { ...x, language: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <Input
                        placeholder="Proficiency (e.g. Native, C1)"
                        value={l.proficiency}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            languages: prev.languages.map((x) =>
                              x.id === l.id ? { ...x, proficiency: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-600 shrink-0"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            languages: prev.languages.filter((x) => x.id !== l.id),
                          }))
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "publications" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        publications: [
                          ...prev.publications,
                          {
                            id: `pub-${crypto.randomUUID()}`,
                            title: "",
                            venue: "",
                            date: "",
                            authors: "",
                            url: "",
                            description: "",
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Publication
                  </Button>
                  {data.publications.map((pub) => (
                    <div key={pub.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Publication Title"
                          value={pub.title}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              publications: prev.publications.map((x) =>
                                x.id === pub.id ? { ...x, title: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              publications: prev.publications.filter((x) => x.id !== pub.id),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Venue / Journal"
                          value={pub.venue}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              publications: prev.publications.map((x) =>
                                x.id === pub.id ? { ...x, venue: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="Date (YYYY-MM)"
                          value={pub.date}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              publications: prev.publications.map((x) =>
                                x.id === pub.id ? { ...x, date: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <Input
                        placeholder="Authors"
                        value={pub.authors}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            publications: prev.publications.map((x) =>
                              x.id === pub.id ? { ...x, authors: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <Input
                        placeholder="URL / DOI"
                        value={pub.url}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            publications: prev.publications.map((x) =>
                              x.id === pub.id ? { ...x, url: e.target.value } : x
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "volunteering" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        volunteering: [
                          ...prev.volunteering,
                          {
                            id: `vol-${crypto.randomUUID()}`,
                            organization: "",
                            role: "",
                            startDate: "",
                            endDate: "",
                            bullets: [""],
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Volunteering
                  </Button>
                  {data.volunteering.map((v) => (
                    <div key={v.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Role"
                          value={v.role}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              volunteering: prev.volunteering.map((x) =>
                                x.id === v.id ? { ...x, role: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              volunteering: prev.volunteering.filter((x) => x.id !== v.id),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <Input
                        placeholder="Organization"
                        value={v.organization}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            volunteering: prev.volunteering.map((x) =>
                              x.id === v.id ? { ...x, organization: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Start Date"
                          value={v.startDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              volunteering: prev.volunteering.map((x) =>
                                x.id === v.id ? { ...x, startDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="End Date"
                          value={v.endDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              volunteering: prev.volunteering.map((x) =>
                                x.id === v.id ? { ...x, endDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      <Textarea
                        rows={2}
                        placeholder="Bullets (one per line)"
                        value={v.bullets.join("\n")}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            volunteering: prev.volunteering.map((x) =>
                              x.id === v.id ? { ...x, bullets: e.target.value.split("\n") } : x
                            ),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "memberships" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        memberships: [
                          ...prev.memberships,
                          {
                            id: `mem-${crypto.randomUUID()}`,
                            organization: "",
                            role: "",
                            startDate: "",
                            endDate: "",
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Membership
                  </Button>
                  {data.memberships.map((m) => (
                    <div key={m.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Organization (e.g. IEEE, ACM)"
                          value={m.organization}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              memberships: prev.memberships.map((x) =>
                                x.id === m.id ? { ...x, organization: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              memberships: prev.memberships.filter((x) => x.id !== m.id),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          placeholder="Role / Grade"
                          value={m.role}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              memberships: prev.memberships.map((x) =>
                                x.id === m.id ? { ...x, role: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="Start"
                          value={m.startDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              memberships: prev.memberships.map((x) =>
                                x.id === m.id ? { ...x, startDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Input
                          placeholder="End"
                          value={m.endDate}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              memberships: prev.memberships.map((x) =>
                                x.id === m.id ? { ...x, endDate: e.target.value } : x
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "links" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        links: [...prev.links, { id: `lnk-${crypto.randomUUID()}`, label: "", url: "" }],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Link
                  </Button>
                  {data.links.map((l) => (
                    <div key={l.id} className="flex gap-2 items-center">
                      <Input
                        placeholder="Label"
                        value={l.label}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            links: prev.links.map((x) =>
                              x.id === l.id ? { ...x, label: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <Input
                        placeholder="https://..."
                        value={l.url}
                        onChange={(e) =>
                          updateData((prev) => ({
                            ...prev,
                            links: prev.links.map((x) =>
                              x.id === l.id ? { ...x, url: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-600 shrink-0"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            links: prev.links.filter((x) => x.id !== l.id),
                          }))
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {activeSection === "customSections" && (
                <div className="space-y-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateData((prev) => ({
                        ...prev,
                        customSections: [
                          ...prev.customSections,
                          {
                            id: `cs-${crypto.randomUUID()}`,
                            title: "",
                            items: [
                              {
                                id: `csi-${crypto.randomUUID()}`,
                                title: "",
                                subtitle: "",
                                date: "",
                                bullets: [""],
                              },
                            ],
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Custom Section
                  </Button>
                  {data.customSections.map((cs) => (
                    <div key={cs.id} className="space-y-2 rounded-md border border-[var(--border)] p-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Section Title"
                          value={cs.title}
                          onChange={(e) =>
                            updateData((prev) => ({
                              ...prev,
                              customSections: prev.customSections.map((x) =>
                                x.id === cs.id ? { ...x, title: e.target.value } : x
                              ),
                            }))
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              customSections: prev.customSections.filter((x) => x.id !== cs.id),
                            }))
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {cs.items.map((item) => (
                        <div key={item.id} className="space-y-1.5 pl-2 border-l border-[var(--border)]">
                          <Input
                            placeholder="Entry Title"
                            value={item.title}
                            onChange={(e) =>
                              updateData((prev) => ({
                                ...prev,
                                customSections: prev.customSections.map((x) =>
                                  x.id === cs.id
                                    ? {
                                        ...x,
                                        items: x.items.map((it) =>
                                          it.id === item.id ? { ...it, title: e.target.value } : it
                                        ),
                                      }
                                    : x
                                ),
                              }))
                            }
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <Input
                              placeholder="Subtitle"
                              value={item.subtitle}
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  customSections: prev.customSections.map((x) =>
                                    x.id === cs.id
                                      ? {
                                          ...x,
                                          items: x.items.map((it) =>
                                            it.id === item.id
                                              ? { ...it, subtitle: e.target.value }
                                              : it
                                          ),
                                        }
                                      : x
                                  ),
                                }))
                              }
                            />
                            <Input
                              placeholder="Date"
                              value={item.date}
                              onChange={(e) =>
                                updateData((prev) => ({
                                  ...prev,
                                  customSections: prev.customSections.map((x) =>
                                    x.id === cs.id
                                      ? {
                                          ...x,
                                          items: x.items.map((it) =>
                                            it.id === item.id ? { ...it, date: e.target.value } : it
                                          ),
                                        }
                                      : x
                                  ),
                                }))
                              }
                            />
                          </div>
                          <Textarea
                            rows={2}
                            placeholder="Bullets (one per line)"
                            value={item.bullets.join("\n")}
                            onChange={(e) =>
                              updateData((prev) => ({
                                ...prev,
                                customSections: prev.customSections.map((x) =>
                                  x.id === cs.id
                                    ? {
                                        ...x,
                                        items: x.items.map((it) =>
                                          it.id === item.id
                                            ? { ...it, bullets: e.target.value.split("\n") }
                                            : it
                                        ),
                                      }
                                    : x
                                ),
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {completeness.missing.length > 0 && (
                <div className="rounded-md bg-[var(--muted)] p-2.5 text-xs text-[var(--muted-foreground)]">
                  <span className="font-semibold">Missing for 100%:</span>{" "}
                  {completeness.missing.join(", ")}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right: Live Document Preview */}
          <div className="lg:col-span-5 overflow-x-auto rounded-lg border border-[var(--border)] bg-slate-100 dark:bg-slate-900 p-4">
            <div className="origin-top-left scale-[0.58] sm:scale-[0.72] lg:scale-[0.58] xl:scale-[0.65] w-fit">
              <ResumePreview data={data} templateId={templateId} />
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
