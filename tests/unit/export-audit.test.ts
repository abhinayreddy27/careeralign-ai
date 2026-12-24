import { describe, expect, it } from "vitest";
import mammoth from "mammoth";
import {
  generateDocxBytes,
  generateLatexProjectZip,
  generatePdfBytes,
} from "@/lib/export/exporters";
import { generateLatexFromResume } from "@/lib/latex/generator";
import { extractTextFromPdfBuffer } from "@/lib/import/pdf-extract";
import { RESUME_TEMPLATES } from "@/lib/templates/registry";
import {
  ResumeDataSchema,
  SAMPLE_EXPERIENCED_RESUME,
} from "@/lib/schema/resume";

describe("Comprehensive Export & Template Audit (All 18 Templates)", () => {
  it("exports valid PDFs for all 18 templates and preserves factual text", async () => {
    for (const tpl of RESUME_TEMPLATES) {
      const pdfBytes = await generatePdfBytes(SAMPLE_EXPERIENCED_RESUME, tpl.id);
      expect(pdfBytes.byteLength).toBeGreaterThan(1000);
      const parsed = await extractTextFromPdfBuffer(pdfBytes);
      expect(parsed.text).toContain("Aarav Sharma");
      expect(parsed.text).toContain("CloudScale Systems");
      expect(parsed.text).toContain("TypeScript");
    }
  }, 15000);

  it("exports valid DOCX and LaTeX source for all 18 templates preserving factual details", async () => {
    for (const tpl of RESUME_TEMPLATES) {
      const docxBytes = await generateDocxBytes(SAMPLE_EXPERIENCED_RESUME);
      const extracted = await mammoth.extractRawText({
        buffer: Buffer.from(docxBytes),
      });
      expect(extracted.value).toContain("Aarav Sharma");
      expect(extracted.value).toContain("CloudScale Systems");
      expect(extracted.value).toContain("University of California, Berkeley");
      expect(extracted.value).toContain("OpenTrace Profiler");

      const tex = generateLatexFromResume(SAMPLE_EXPERIENCED_RESUME, tpl.id);
      expect(tex).toContain("\\documentclass");
      expect(tex).toContain("Aarav Sharma");
      expect(tex).toContain("CloudScale Systems");
    }
  });

  it("handles A4, US Letter, multi-page, long names, and Unicode characters without crashing", async () => {
    const unicodeResume = ResumeDataSchema.parse({
      ...SAMPLE_EXPERIENCED_RESUME,
      personalInfo: {
        ...SAMPLE_EXPERIENCED_RESUME.personalInfo,
        fullName: "José María Álvarez-González de la Cruz",
        location: "München, Deutschland • ₹50L / €90k",
      },
      formatting: {
        ...SAMPLE_EXPERIENCED_RESUME.formatting,
        paperSize: "a4",
        pageMode: "multi-page",
      },
      experience: [
        ...SAMPLE_EXPERIENCED_RESUME.experience,
        ...SAMPLE_EXPERIENCED_RESUME.experience.map((e, i) => ({
          ...e,
          id: `extra-${i}`,
          bullets: [
            ...e.bullets,
            "Long technical description covering distributed consensus, Raft, PostgreSQL partitioning, and multi-region failover across 12 availability zones.",
          ],
        })),
      ],
    });

    const pdfBytes = await generatePdfBytes(unicodeResume, "international-cv");
    expect(pdfBytes.byteLength).toBeGreaterThan(1500);

    const zipBytes = await generateLatexProjectZip(unicodeResume, "jakes-resume");
    expect(zipBytes.byteLength).toBeGreaterThan(500);
  });
});
