import { NextResponse } from "next/server";
import { z } from "zod";
import mammoth from "mammoth";
import { ResumeDataSchema } from "@/lib/schema/resume";
import { generateDocxBytes, generatePdfBytes } from "@/lib/export/exporters";
import { analyzeResumeAts, AtsWeightsSchema } from "@/lib/ats/engine";
import { extractTextFromPdfBuffer } from "@/lib/import/pdf-extract";
import { getAuthContext } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/ai/gemini";

const atsRequestSchema = z.object({
  resume: ResumeDataSchema,
  templateId: z.string().default("traditional-ats"),
  jobDescription: z.string().optional(),
  weights: AtsWeightsSchema.partial().optional(),
  runExtractionTest: z.boolean().default(true),
});

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`ats:${auth.ctx.userId}`, 30, 60_000)) {
    return NextResponse.json({ error: "ATS rate limit exceeded." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = atsRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid ATS request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { resume, templateId, jobDescription, weights, runExtractionTest } = parsed.data;
    let extractedPdfText: string | undefined;
    let extractedDocxText: string | undefined;
    let pdfStatus: "passed" | "failed" | "not_tested" = "not_tested";
    let docxStatus: "passed" | "failed" | "not_tested" = "not_tested";

    if (runExtractionTest) {
      try {
        const pdfBytes = await generatePdfBytes(resume, templateId);
        const pdfResult = await extractTextFromPdfBuffer(pdfBytes);
        extractedPdfText = pdfResult.text;
        pdfStatus = extractedPdfText.trim().length >= 30 ? "passed" : "failed";
      } catch (err) {
        pdfStatus = "failed";
        console.warn("PDF extraction test warning:", err instanceof Error ? err.message : "unknown");
      }

      try {
        const docxBytes = await generateDocxBytes(resume, templateId);
        const docxResult = await mammoth.extractRawText({
          buffer: Buffer.from(docxBytes),
        });
        extractedDocxText = docxResult.value;
        docxStatus = extractedDocxText.trim().length >= 30 ? "passed" : "failed";
      } catch (err) {
        docxStatus = "failed";
        console.warn("DOCX extraction test warning:", err instanceof Error ? err.message : "unknown");
      }
    }

    const report = analyzeResumeAts(
      resume,
      jobDescription,
      weights,
      extractedPdfText,
      extractedDocxText,
      { pdf: pdfStatus, docx: docxStatus }
    );

    return NextResponse.json({
      report,
      extractionTest: {
        ran: runExtractionTest,
        extractedLength: extractedPdfText?.length ?? 0,
        docxExtractedLength: extractedDocxText?.length ?? 0,
        sample: extractedPdfText?.slice(0, 600) ?? "",
      },
    });
  } catch (err) {
    console.error("ATS analysis error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Failed to run ATS compatibility analysis." },
      { status: 500 }
    );
  }
}
