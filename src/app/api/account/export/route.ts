import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/guards";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  const supabase = await createServerSupabaseClient();
  if (!supabase || auth.ctx.isGuestDev) {
    return NextResponse.json({
      mode: "local_guest",
      message: "Supabase not configured; export local workspace bundle from Settings.",
    });
  }

  const uid = auth.ctx.userId;
  const [
    profile,
    resumes,
    versions,
    latexProjects,
    coverLetters,
    interviews,
    applications,
    atsAnalyses,
    settings,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", uid).single(),
    supabase.from("resumes").select("*").eq("user_id", uid),
    supabase.from("resume_versions").select("*").eq("user_id", uid),
    supabase.from("latex_projects").select("*").eq("user_id", uid),
    supabase.from("cover_letters").select("*").eq("user_id", uid),
    supabase.from("interview_sessions").select("*").eq("user_id", uid),
    supabase.from("job_applications").select("*").eq("user_id", uid),
    supabase.from("ats_analyses").select("*").eq("user_id", uid),
    supabase.from("user_settings").select("*").eq("user_id", uid).single(),
  ]);

  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    userId: uid,
    profile: profile.data,
    resumes: resumes.data ?? [],
    resumeVersions: versions.data ?? [],
    latexProjects: latexProjects.data ?? [],
    coverLetters: coverLetters.data ?? [],
    interviewSessions: interviews.data ?? [],
    jobApplications: applications.data ?? [],
    atsAnalyses: atsAnalyses.data ?? [],
    settings: settings.data,
  });
}
