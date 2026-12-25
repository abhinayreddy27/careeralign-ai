import { NextResponse } from "next/server";
import { z } from "zod";
import { ResumeDataSchema } from "@/lib/schema/resume";
import { callGeminiJson, checkRateLimit } from "@/lib/ai/gemini";
import { getAuthContext } from "@/lib/auth/guards";

const careerRequestSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("cover_letter"),
    resume: ResumeDataSchema,
    companyName: z.string().min(1),
    jobTitle: z.string().min(1),
    hiringManager: z.string().default("Hiring Manager"),
    tone: z.enum(["professional", "enthusiastic", "concise", "technical"]).default("professional"),
    jobDescription: z.string().default(""),
  }),
  z.object({
    type: z.literal("interview_prep"),
    resume: ResumeDataSchema,
    jobDescription: z.string().default(""),
    focus: z
      .enum(["all", "hr", "technical", "project", "behavioral", "coding", "sql"])
      .default("all"),
  }),
  z.object({
    type: z.literal("linkedin"),
    resume: ResumeDataSchema,
    currentHeadline: z.string().default(""),
    currentAbout: z.string().default(""),
  }),
  z.object({
    type: z.literal("latex_error"),
    latexLog: z.string().min(1),
    sourceSnippet: z.string().default(""),
  }),
]);

const CoverLetterOutputSchema = z.object({
  content: z.string(),
});

const InterviewOutputSchema = z.object({
  questions: z.array(
    z.object({
      category: z.string(),
      question: z.string(),
      framework: z.string(),
      starTip: z.string(),
    })
  ),
});

const LinkedInOutputSchema = z.object({
  headlineSuggestions: z.array(z.string()),
  aboutSuggestion: z.string(),
  experienceRecommendations: z.array(z.string()),
  skillsRecommendations: z.array(z.string()),
});

const LatexErrorOutputSchema = z.object({
  explanation: z.string(),
  suggestedFix: z.string(),
});

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  const limit = auth.ctx.isGuestDev ? 8 : 25;
  if (!checkRateLimit(`career:${auth.ctx.userId}`, limit, 60_000)) {
    return NextResponse.json({ error: "Rate limit exceeded." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = careerRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    if (payload.type === "cover_letter") {
      const prompt = `Write a truthful ${payload.tone} cover letter for ${payload.jobTitle} at ${payload.companyName}, addressed to ${payload.hiringManager}. Use ONLY facts from this resume: ${JSON.stringify(payload.resume.personalInfo)} ${payload.resume.summary} ${JSON.stringify(payload.resume.experience)} ${JSON.stringify(payload.resume.personalProjects)}. JD: ${payload.jobDescription.slice(0, 3000)}. Return JSON: {"content": "..."}`;
      const res = await callGeminiJson(prompt, CoverLetterOutputSchema);
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
      return NextResponse.json(res.data);
    }

    if (payload.type === "interview_prep") {
      const prompt = `Generate 8 realistic interview questions (focus: ${payload.focus}) with answer frameworks and STAR method guidance based ONLY on this resume and JD. Resume: ${JSON.stringify(payload.resume.experience)} ${JSON.stringify(payload.resume.academicProjects)} ${JSON.stringify(payload.resume.personalProjects)}. JD: ${payload.jobDescription.slice(0, 3000)}. Return JSON: {"questions": [{"category":"HR|Technical|Resume|Project|Behavioral","question":"...","framework":"...","starTip":"..."}]}`;
      const res = await callGeminiJson(prompt, InterviewOutputSchema);
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
      return NextResponse.json(res.data);
    }

    if (payload.type === "linkedin") {
      const prompt = `Provide truthful LinkedIn profile optimization suggestions based on this resume. Current headline: ${payload.currentHeadline}. Current about: ${payload.currentAbout}. Resume: ${JSON.stringify(payload.resume)}. Return JSON: {"headlineSuggestions":["..."],"aboutSuggestion":"...","experienceRecommendations":["..."],"skillsRecommendations":["..."]}`;
      const res = await callGeminiJson(prompt, LinkedInOutputSchema);
      if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
      return NextResponse.json(res.data);
    }

    const prompt = `Explain this LaTeX compiler error and suggest a concrete fix. Log:\n${payload.latexLog.slice(0, 3000)}\nSource snippet:\n${payload.sourceSnippet.slice(0, 1500)}\nReturn JSON: {"explanation":"...","suggestedFix":"..."}`;
    const res = await callGeminiJson(prompt, LatexErrorOutputSchema);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
    return NextResponse.json(res.data);
  } catch {
    return NextResponse.json({ error: "AI request failed." }, { status: 500 });
  }
}
