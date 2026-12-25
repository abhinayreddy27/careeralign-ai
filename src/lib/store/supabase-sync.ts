"use client";

import { createClient } from "@/lib/supabase/client";
import type { MasterProfile } from "@/lib/schema/master-profile";
import type {
  StoredAtsHistory,
  StoredCoverLetter,
  StoredInterviewSession,
  StoredJobApplication,
  StoredLatexProject,
  StoredResume,
  StoredResumeVersion,
} from "./workspace-store";

export type CloudResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function getClientAndUser() {
  const supabase = createClient();
  if (!supabase) return { supabase: null, user: null };
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return { supabase, user: null };
  return { supabase, user };
}

export async function fetchAllCloudWorkspaceData(): Promise<
  CloudResult<{
    resumes: StoredResume[];
    versions: StoredResumeVersion[];
    applications: StoredJobApplication[];
    coverLetters: StoredCoverLetter[];
    interviews: StoredInterviewSession[];
    atsHistory: StoredAtsHistory[];
    masterProfile: MasterProfile | null;
    latexProjects: StoredLatexProject[];
  }>
> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) {
    return { ok: false, error: "Not authenticated with Supabase." };
  }

  const [resRes, verRes, appRes, clRes, intRes, atsRes, mpRes, lpRes, lpfRes] = await Promise.all([
    supabase.from("resumes").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("resume_versions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("job_applications").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("cover_letters").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("interview_sessions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("ats_analyses").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("master_profiles").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("latex_projects").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("latex_project_files").select("*").eq("user_id", user.id),
  ]);

  const firstErr =
    resRes.error ||
    verRes.error ||
    appRes.error ||
    clRes.error ||
    intRes.error ||
    atsRes.error ||
    mpRes.error ||
    lpRes.error ||
    lpfRes.error;
  if (firstErr) {
    return { ok: false, error: firstErr.message };
  }

  const resumes: StoredResume[] = (resRes.data || []).map((r) => ({
    id: r.id,
    title: r.title,
    templateId: r.template_id,
    editorMode: r.editor_mode,
    data: r.data,
    richTextHtml: r.rich_text_html ?? undefined,
    completenessScore: r.completeness_score,
    deletedAt: r.deleted_at ?? null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));

  const versions: StoredResumeVersion[] = (verRes.data || []).map((v) => ({
    id: v.id,
    resumeId: v.resume_id,
    versionNumber: v.version_number,
    label: v.label,
    templateId: v.template_id,
    data: v.data,
    createdAt: v.created_at,
  }));

  const applications: StoredJobApplication[] = (appRes.data || []).map((a) => ({
    id: a.id,
    company: a.company,
    jobTitle: a.job_title,
    jobDescription: a.job_description || "",
    applicationUrl: a.application_url || "",
    applicationDate: a.application_date || "",
    resumeId: a.resume_id || "",
    resumeTitle: resumes.find((r) => r.id === a.resume_id)?.title || "Resume",
    notes: a.notes || "",
    status: a.status,
    updatedAt: a.updated_at,
  }));

  const coverLetters: StoredCoverLetter[] = (clRes.data || []).map((c) => ({
    id: c.id,
    companyName: c.company_name,
    jobTitle: c.job_title,
    hiringManager: c.hiring_manager,
    tone: c.tone,
    content: c.content,
    resumeId: c.resume_id ?? undefined,
    createdAt: c.created_at,
  }));

  const interviews: StoredInterviewSession[] = (intRes.data || []).map((s) => ({
    id: s.id,
    title: s.title,
    questions: s.questions || [],
    notes: s.notes || "",
    createdAt: s.created_at,
  }));

  const atsHistory: StoredAtsHistory[] = (atsRes.data || []).map((a) => ({
    id: a.id,
    resumeTitle: resumes.find((r) => r.id === a.resume_id)?.title || "Resume",
    jobTitle: (a.report as { parsedJd?: { jobTitle?: string } })?.parsedJd?.jobTitle || "ATS Check",
    overallScore: a.overall_score,
    generalQualityScore: a.general_quality_score,
    createdAt: a.created_at,
  }));

  const filesByProject = new Map<string, Array<{ path: string; content: string }>>();
  for (const f of lpfRes.data || []) {
    const arr = filesByProject.get(f.project_id) ?? [];
    arr.push({ path: f.file_path, content: f.content });
    filesByProject.set(f.project_id, arr);
  }

  const latexProjects: StoredLatexProject[] = (lpRes.data || []).map((p) => ({
    id: p.id,
    name: p.name,
    entryFile: p.entry_file || "main.tex",
    files: filesByProject.get(p.id) ?? [],
    lastCompileStatus: p.last_compile_status ?? undefined,
    lastCompileLog: p.last_compile_log ?? undefined,
    updatedAt: p.updated_at,
  }));

  return {
    ok: true,
    data: {
      resumes,
      versions,
      applications,
      coverLetters,
      interviews,
      atsHistory,
      masterProfile: mpRes.data?.data ?? null,
      latexProjects,
    },
  };
}

export async function upsertResumeToCloud(resume: StoredResume): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase.from("resumes").upsert({
    id: resume.id,
    user_id: user.id,
    title: resume.title,
    template_id: resume.templateId,
    editor_mode: resume.editorMode,
    is_fresher_mode: resume.data.fresherMode,
    completeness_score: resume.completenessScore,
    data: resume.data,
    rich_text_html: resume.richTextHtml ?? null,
    deleted_at: resume.deletedAt ?? null,
    updated_at: resume.updatedAt,
  });
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function softDeleteResumeInCloud(id: string, deletedAt: string | null): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase
    .from("resumes")
    .update({ deleted_at: deletedAt })
    .eq("id", id)
    .eq("user_id", user.id);
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function permanentlyDeleteResumeInCloud(id: string): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase
    .from("resumes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function upsertVersionToCloud(version: StoredResumeVersion): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase.from("resume_versions").upsert({
    id: version.id,
    resume_id: version.resumeId,
    user_id: user.id,
    version_number: version.versionNumber,
    label: version.label,
    template_id: version.templateId,
    data: version.data,
  });
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function upsertMasterProfileToCloud(profile: MasterProfile): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase.from("master_profiles").upsert({
    user_id: user.id,
    version: profile.version,
    data: profile,
  });
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function upsertJobApplicationToCloud(app: StoredJobApplication): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase.from("job_applications").upsert({
    id: app.id,
    user_id: user.id,
    resume_id: app.resumeId || null,
    company: app.company,
    job_title: app.jobTitle,
    job_description: app.jobDescription,
    application_url: app.applicationUrl,
    application_date: app.applicationDate || null,
    notes: app.notes,
    status: app.status,
  });
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function deleteJobApplicationInCloud(id: string): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase
    .from("job_applications")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function upsertCoverLetterToCloud(letter: StoredCoverLetter): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase.from("cover_letters").upsert({
    id: letter.id,
    user_id: user.id,
    company_name: letter.companyName,
    job_title: letter.jobTitle,
    hiring_manager: letter.hiringManager,
    tone: letter.tone,
    content: letter.content,
  });
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function deleteCoverLetterInCloud(id: string): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase
    .from("cover_letters")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function upsertInterviewSessionToCloud(
  session: StoredInterviewSession
): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase.from("interview_sessions").upsert({
    id: session.id,
    user_id: user.id,
    title: session.title,
    questions: session.questions,
    notes: session.notes,
  });
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function deleteInterviewSessionInCloud(id: string): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase
    .from("interview_sessions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function recordAtsAnalysisInCloud(
  entry: StoredAtsHistory,
  report: Record<string, unknown>,
  resumeId?: string
): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase.from("ats_analyses").insert({
    id: entry.id,
    user_id: user.id,
    resume_id: resumeId || null,
    overall_score: entry.overallScore,
    general_quality_score: entry.generalQualityScore,
    weights: report.weights ?? {},
    category_scores: report.categoryScores ?? {},
    report,
  });
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}

export async function upsertLatexProjectToCloud(project: {
  id: string;
  name: string;
  entryFile: string;
  files: Array<{ path: string; content: string }>;
  lastCompileStatus?: "success" | "error" | "pending";
  lastCompileLog?: string;
}): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error: projErr } = await supabase.from("latex_projects").upsert({
    id: project.id,
    user_id: user.id,
    name: project.name,
    entry_file: project.entryFile,
    last_compile_status: project.lastCompileStatus ?? null,
    last_compile_log: project.lastCompileLog ?? null,
  });
  if (projErr) return { ok: false, error: projErr.message };

  for (const f of project.files) {
    const { error: fileErr } = await supabase.from("latex_project_files").upsert(
      {
        project_id: project.id,
        user_id: user.id,
        file_path: f.path,
        content: f.content,
      },
      { onConflict: "project_id,file_path" }
    );
    if (fileErr) return { ok: false, error: fileErr.message };
  }
  return { ok: true, data: undefined };
}

export async function deleteLatexProjectInCloud(id: string): Promise<CloudResult> {
  const { supabase, user } = await getClientAndUser();
  if (!supabase || !user) return { ok: true, data: undefined };
  const { error } = await supabase
    .from("latex_projects")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  return error ? { ok: false, error: error.message } : { ok: true, data: undefined };
}
