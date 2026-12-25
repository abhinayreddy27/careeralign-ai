"use client";

import * as React from "react";
import Editor from "@monaco-editor/react";
import JSZip from "jszip";
import { toast } from "sonner";
import {
  Download,
  FileCode2,
  FolderArchive,
  Play,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RESUME_TEMPLATES } from "@/lib/templates/registry";
import { generateLatexFromResume } from "@/lib/latex/generator";
import {
  appendLatexHistory,
  getActiveResume,
  listLatexHistory,
  listLatexProjects,
  saveLatexProject,
  type LatexCompileHistoryItem,
  type StoredLatexProject,
} from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { upsertLatexProjectToCloud } from "@/lib/store/supabase-sync";

interface LatexFile {
  path: string;
  content: string;
}

const LATEX_SNIPPETS: Array<{ label: string; code: string }> = [
  {
    label: "Insert Experience Entry",
    code: `\n\\resumeSubheading\n  {Software Engineer}{2024 -- Present}\n  {Company Name}{City, Country}\n  \\resumeItemListStart\n    \\resumeItem{Built scalable service improving latency by X\\%.}\n  \\resumeItemListEnd\n`,
  },
  {
    label: "Insert Project Entry",
    code: `\n\\resumeProjectHeading\n  {\\textbf{Project Name} $|$ \\emph{TypeScript, Next.js}}{2025}\n  \\resumeItemListStart\n    \\resumeItem{Implemented key feature with automated tests.}\n  \\resumeItemListEnd\n`,
  },
  {
    label: "Insert Section Header",
    code: `\n\\section{Certifications}\n\\resumeItemListStart\n  \\resumeItem{\\textbf{Certification Name} --- Issuer (Year)}\n\\resumeItemListEnd\n`,
  },
];

export default function LatexStudioPage() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();
  if (!hydrated) {
    return (
      <AppShell title="LaTeX Studio">
        <div className="p-6 text-sm text-[var(--muted-foreground)]">Loading LaTeX Studio...</div>
      </AppShell>
    );
  }
  return <LatexStudioContent key={workspaceEpoch} />;
}

function LatexStudioContent() {
  const [savedProjects, setSavedProjects] = React.useState<StoredLatexProject[]>(() =>
    listLatexProjects()
  );
  const [projectId, setProjectId] = React.useState<string>(() => {
    const existing = listLatexProjects();
    return existing[0]?.id ?? crypto.randomUUID();
  });
  const [projectName, setProjectName] = React.useState<string>(() => {
    const existing = listLatexProjects();
    return existing[0]?.name ?? `${getActiveResume().title} (LaTeX)`;
  });
  const [files, setFiles] = React.useState<LatexFile[]>(() => {
    const existing = listLatexProjects();
    if (existing[0] && existing[0].files.length > 0) {
      return existing[0].files;
    }
    const active = getActiveResume();
    const tex = generateLatexFromResume(active.data, active.templateId);
    return [
      { path: "main.tex", content: tex },
      { path: "custom.sty", content: "% Optional custom LaTeX macros\n" },
    ];
  });
  const [activeFilePath, setActiveFilePath] = React.useState("main.tex");
  const [templateId, setTemplateId] = React.useState(() => getActiveResume().templateId);
  const [autoCompile, setAutoCompile] = React.useState(false);
  const [compiling, setCompiling] = React.useState(false);
  const [compileLog, setCompileLog] = React.useState(
    "Ready. Click Compile to render PDF via the isolated Tectonic service."
  );
  const [pdfUrl, setPdfUrl] = React.useState<string | null>(null);
  const [aiExplanation, setAiExplanation] = React.useState<string | null>(null);
  const [zoom, setZoom] = React.useState("100");
  const [pageNum, setPageNum] = React.useState(1);
  const [history, setHistory] = React.useState<LatexCompileHistoryItem[]>(() =>
    listLatexHistory()
  );
  const abortRef = React.useRef<AbortController | null>(null);

  const activeFile = files.find((f) => f.path === activeFilePath) ?? files[0];

  const handleLoadTemplate = (tplId: string) => {
    setTemplateId(tplId);
    const active = getActiveResume();
    const tex = generateLatexFromResume(active.data, tplId);
    setFiles((prev) =>
      prev.map((f) => (f.path === "main.tex" ? { ...f, content: tex } : f))
    );
    toast.success(`Loaded ${tplId} LaTeX source from your resume data.`);
  };

  const handleCompile = React.useCallback(async () => {
    if (files.length === 0) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setCompiling(true);
    setCompileLog("Waking isolated LaTeX compiler & compiling (Render free tier may take up to 50s on cold start)...");
    setAiExplanation(null);
    try {
      const res = await fetch("/api/latex/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryFile: "main.tex", files }),
        signal: controller.signal,
      });
      const json = await res.json();
      const logText = json.log || json.error || "No log output.";
      setCompileLog(logText);

      const status = res.ok && json.pdfBase64 ? "success" : "error";
      appendLatexHistory({
        id: `ltx-${crypto.randomUUID()}`,
        entryFile: "main.tex",
        status,
        log: logText.slice(0, 400),
        createdAt: new Date().toISOString(),
      });
      setHistory(listLatexHistory());
      const saved = saveLatexProject({
        id: projectId,
        name: projectName,
        entryFile: "main.tex",
        files,
        lastCompileStatus: status,
        lastCompileLog: logText.slice(0, 1000),
        updatedAt: new Date().toISOString(),
      });
      setSavedProjects(listLatexProjects());
      const cloudRes = await upsertLatexProjectToCloud(saved);
      if (!cloudRes.ok) {
        toast.warning(`LaTeX project cloud sync failed: ${cloudRes.error}`);
      }

      if (status === "success") {
        const bytes = Uint8Array.from(atob(json.pdfBase64), (c) => c.charCodeAt(0));
        const blob = new Blob([bytes], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        setPdfUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return url;
        });
        toast.success(json.cached ? "LaTeX PDF loaded from cache." : "LaTeX compiled to PDF.");
      } else {
        toast.error(json.compilerUnavailable ? "Compiler container offline" : "Compilation error");
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        setCompileLog("Compilation cancelled by user.");
        toast.info("Compilation cancelled.");
      } else {
        toast.error("Failed to reach compilation endpoint.");
      }
    } finally {
      setCompiling(false);
    }
  }, [files, projectId, projectName]);

  React.useEffect(() => {
    if (!autoCompile || files.length === 0) return;
    const t = setTimeout(() => {
      handleCompile();
    }, 1500);
    return () => clearTimeout(t);
  }, [files, autoCompile, handleCompile]);

  const handleAddFile = () => {
    const name = window.prompt("New file name (.tex, .bib, .cls, .sty):", "references.bib");
    if (!name) return;
    if (!/\.(tex|bib|cls|sty|txt)$/i.test(name)) {
      toast.error("Allowed extensions: .tex, .bib, .cls, .sty, .txt");
      return;
    }
    if (files.some((f) => f.path === name)) {
      toast.error("File already exists.");
      return;
    }
    setFiles((prev) => [...prev, { path: name, content: `% ${name}\n` }]);
    setActiveFilePath(name);
  };

  const handleDownloadZip = async () => {
    const zip = new JSZip();
    files.forEach((f) => zip.file(f.path, f.content));
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "careeralign_latex_project.zip";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded complete LaTeX project ZIP.");
  };

  const handleExplainError = async () => {
    try {
      const res = await fetch("/api/ai/career", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "latex_error",
          latexLog: compileLog,
          sourceSnippet: activeFile?.content.slice(0, 1200) || "",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "AI explanation unavailable.");
        return;
      }
      setAiExplanation(`${json.explanation}\n\nSuggested Fix:\n${json.suggestedFix}`);
    } catch {
      toast.error("Failed to explain LaTeX error.");
    }
  };

  const handleSaveProject = async () => {
    const saved = saveLatexProject({
      id: projectId,
      name: projectName,
      entryFile: "main.tex",
      files,
      updatedAt: new Date().toISOString(),
    });
    setSavedProjects(listLatexProjects());
    const cloudRes = await upsertLatexProjectToCloud(saved);
    if (!cloudRes.ok) {
      toast.error(`Cloud save failed: ${cloudRes.error}`);
      return;
    }
    toast.success("LaTeX project saved.");
  };

  const handleSelectProject = (id: string) => {
    if (id === "__new__") {
      const active = getActiveResume();
      const newId = crypto.randomUUID();
      setProjectId(newId);
      setProjectName(`${active.title} (LaTeX)`);
      setFiles([
        { path: "main.tex", content: generateLatexFromResume(active.data, templateId) },
        { path: "custom.sty", content: "% Optional custom LaTeX macros\n" },
      ]);
      setActiveFilePath("main.tex");
      toast.info("Started new LaTeX project.");
      return;
    }
    const found = savedProjects.find((p) => p.id === id);
    if (!found) return;
    setProjectId(found.id);
    setProjectName(found.name);
    setFiles(found.files.length > 0 ? found.files : files);
    setActiveFilePath(found.entryFile || "main.tex");
    toast.success(`Loaded project: ${found.name}`);
  };

  return (
    <AppShell
      title="LaTeX Studio"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 text-xs mr-2">
            <span>Auto-compile</span>
            <Switch checked={autoCompile} onCheckedChange={setAutoCompile} />
          </div>
          <Button variant="outline" size="sm" onClick={handleSaveProject}>
            <Save className="h-4 w-4" /> Save
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownloadZip}>
            <FolderArchive className="h-4 w-4" /> ZIP
          </Button>
          {pdfUrl && (
            <a href={pdfUrl} download="resume_latex.pdf">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4" /> PDF
              </Button>
            </a>
          )}
          {compiling ? (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => abortRef.current?.abort()}
            >
              Cancel
            </Button>
          ) : (
            <Button size="sm" onClick={handleCompile}>
              <Play className="h-4 w-4" /> Compile
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
          <span>
            Custom LaTeX edits cannot always be losslessly converted back into Visual Builder
            JSON. Shell escape (<code>\write18</code>), arbitrary system file I/O, and network
            packages are blocked in the isolated Tectonic worker.
          </span>
          <div className="flex flex-wrap gap-2">
            <Select
              className="w-48 h-8 text-xs bg-[var(--background)] text-[var(--foreground)]"
              value={projectId}
              onChange={(e) => handleSelectProject(e.target.value)}
              aria-label="Select saved LaTeX project"
            >
              {!savedProjects.some((p) => p.id === projectId) && (
                <option value={projectId}>{projectName} (Unsaved)</option>
              )}
              {savedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              <option value="__new__">+ New LaTeX Project</option>
            </Select>
            <Select
              className="w-44 h-8 text-xs bg-[var(--background)] text-[var(--foreground)]"
              value=""
              onChange={(e) => {
                const snip = LATEX_SNIPPETS.find((s) => s.label === e.target.value);
                if (!snip || !activeFile) return;
                setFiles((prev) =>
                  prev.map((f) =>
                    f.path === activeFilePath
                      ? { ...f, content: f.content + snip.code }
                      : f
                  )
                );
                toast.success(`Inserted: ${snip.label}`);
              }}
              aria-label="Insert reusable LaTeX snippet"
            >
              <option value="">Insert Snippet...</option>
              {LATEX_SNIPPETS.map((s) => (
                <option key={s.label} value={s.label}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Select
              className="w-52 h-8 text-xs bg-[var(--background)] text-[var(--foreground)]"
              value={templateId}
              onChange={(e) => handleLoadTemplate(e.target.value)}
              aria-label="Load LaTeX template"
            >
              {RESUME_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  Load: {t.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* File Tree */}
          <Card className="lg:col-span-2">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-xs uppercase">Files</CardTitle>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleAddFile}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </CardHeader>
            <CardContent className="p-2 space-y-1">
              {files.map((f) => (
                <div
                  key={f.path}
                  className={`flex items-center justify-between rounded px-2 py-1.5 text-xs ${
                    f.path === activeFilePath
                      ? "bg-[var(--accent)] text-[var(--accent-foreground)] font-medium"
                      : "hover:bg-[var(--muted)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveFilePath(f.path)}
                    className="flex items-center gap-1.5 truncate flex-1 text-left cursor-pointer"
                  >
                    <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{f.path}</span>
                  </button>
                  {f.path !== "main.tex" && (
                    <button
                      type="button"
                      onClick={() => {
                        setFiles((prev) => prev.filter((x) => x.path !== f.path));
                        if (activeFilePath === f.path) setActiveFilePath("main.tex");
                      }}
                      className="text-red-600 p-0.5 cursor-pointer"
                      aria-label={`Delete ${f.path}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Monaco Editor */}
          <Card className="lg:col-span-5 overflow-hidden">
            <div className="h-[540px]">
              <Editor
                height="100%"
                language="latex"
                theme="vs-dark"
                value={activeFile?.content || ""}
                onChange={(val) => {
                  const next = val ?? "";
                  setFiles((prev) =>
                    prev.map((f) =>
                      f.path === activeFilePath ? { ...f, content: next } : f
                    )
                  );
                }}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  wordWrap: "on",
                  lineNumbers: "on",
                }}
              />
            </div>
          </Card>

          {/* PDF Preview & Logs */}
          <div className="lg:col-span-5 space-y-4">
            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm">Rendered PDF Preview</CardTitle>
                <div className="flex items-center gap-1.5 text-xs">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </Button>
                  <span>Pg {pageNum}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => setPageNum((p) => p + 1)}
                  >
                    Next
                  </Button>
                  <Select
                    className="w-20 h-7 text-xs"
                    value={zoom}
                    onChange={(e) => setZoom(e.target.value)}
                    aria-label="PDF zoom level"
                  >
                    <option value="75">75%</option>
                    <option value="100">100%</option>
                    <option value="125">125%</option>
                    <option value="150">150%</option>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {pdfUrl ? (
                  <iframe
                    src={`${pdfUrl}#page=${pageNum}&zoom=${zoom}`}
                    title="Compiled LaTeX PDF"
                    className="w-full h-[360px] rounded border border-[var(--border)]"
                  />
                ) : (
                  <div className="flex h-[360px] items-center justify-center rounded border border-dashed border-[var(--border)] text-xs text-[var(--muted-foreground)] text-center p-6">
                    Click Compile to render your LaTeX project in the isolated Tectonic
                    container. Recent compile runs: {history.length}.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-xs uppercase">Compilation Logs</CardTitle>
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={handleExplainError}>
                  <Sparkles className="h-3.5 w-3.5" /> Explain Error with AI
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                <pre className="max-h-32 overflow-y-auto rounded bg-[var(--muted)] p-2.5 text-[11px] whitespace-pre-wrap">
                  {compileLog}
                </pre>
                {aiExplanation && (
                  <div className="rounded bg-[var(--accent)] p-2.5 text-xs whitespace-pre-wrap">
                    {aiExplanation}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
