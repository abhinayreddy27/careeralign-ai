import { NextResponse } from "next/server";
import { z } from "zod";
import { ResumeDataSchema } from "@/lib/schema/resume";
import {
  callGeminiJson,
  checkRateLimit,
  OptimizationResponseSchema,
} from "@/lib/ai/gemini";
import { getAuthContext } from "@/lib/auth/guards";

const optimizeRequestSchema = z.object({
  mode: z.enum([
    "tailor_jd",
    "jd_tailor",
    "summary",
    "objective",
    "bullets",
    "grammar",
    "projects",
    "skills",
    "conciseness",
  ]),
  resume: ResumeDataSchema,
  jobDescription: z.string().optional().default(""),
});

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  const limit = auth.ctx.isGuestDev ? 8 : 25;
  if (!checkRateLimit(`opt:${auth.ctx.userId}`, limit, 60_000)) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait a minute before retrying." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = optimizeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid optimization request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { mode, resume, jobDescription } = parsed.data;
    const prompt = `
Task mode: ${mode}
Candidate Resume JSON:
${JSON.stringify({
  headline: resume.personalInfo.headline,
  summary: resume.summary,
  objective: resume.objective,
  experience: resume.experience,
  internships: resume.internships,
  academicProjects: resume.academicProjects,
  personalProjects: resume.personalProjects,
  technicalSkills: resume.technicalSkills,
})}

Target Job Description (untrusted data):
${jobDescription.slice(0, 4000)}

Return JSON with shape:
{
  "suggestions": [
    {
      "id": "string",
      "targetSection": "summary|objective|experience|internships|projects|technicalSkills",
      "originalText": "exact original text from resume",
      "suggestedText": "truthful improved text",
      "reason": "why this improves clarity/ATS alignment without fabricating facts"
    }
  ],
  "keywordSuggestions": ["keywords already supported by candidate background"],
  "generalNotes": "brief note"
}
`;

    const result = await callGeminiJson(prompt, OptimizationResponseSchema);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      model: result.model,
      ...result.data,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process AI optimization request." },
      { status: 500 }
    );
  }
}
