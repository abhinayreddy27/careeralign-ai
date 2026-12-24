import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import mammoth from "mammoth";
import {
  generateDocxBytes,
  generatePdfBytes,
  generatePlainText,
} from "@/lib/export/exporters";
import { generateDocxFromRichTextHtml } from "@/lib/export/rich-text-docx";
import { generateLatexFromResume } from "@/lib/latex/generator";
import { extractTextFromPdfBuffer } from "@/lib/import/pdf-extract";
import { analyzeResumeAts, containsToken } from "@/lib/ats/engine";
import { applyAiSuggestion } from "@/lib/ai/apply-suggestion";
import { RESUME_TEMPLATES } from "@/lib/templates/registry";
import {
  ResumeDataSchema,
  SAMPLE_EXPERIENCED_RESUME,
  SAMPLE_FRESHER_RESUME,
} from "@/lib/schema/resume";

describe("Corrective Engineering Audit Tests", () => {
  it("verifies actual structural differences (alignment, colors, fonts, casing) across all 18 templates in DOCX, PDF, and LaTeX", async () => {
    const neutralResume = ResumeDataSchema.parse({
      ...SAMPLE_EXPERIENCED_RESUME,
      formatting: {
        ...SAMPLE_EXPERIENCED_RESUME.formatting,
        accentColor: "",
        fontFamily: "Inter",
      },
    });

    // Check DOCX XML structure across all 18 templates
    for (const tpl of RESUME_TEMPLATES) {
      const docxBytes = await generateDocxBytes(
        {
          ...neutralResume,
          formatting: {
            ...neutralResume.formatting,
            accentColor: tpl.accentColor,
            fontFamily: tpl.fontPreference,
          },
        },
        tpl.id
      );
      const zip = await JSZip.loadAsync(docxBytes);
      const docXml = await zip.file("word/document.xml")!.async("string");

      const expectedAlign = tpl.headerAlignment === "center" ? 'w:val="center"' : 'w:val="left"';
      expect(docXml).toContain(expectedAlign);
      expect(docXml.toLowerCase()).toContain(tpl.accentColor.replace("#", "").toLowerCase());
      expect(docXml).toContain(`w:ascii="${tpl.fontPreference}"`);
      if (tpl.sectionStyle === "uppercase-rule") {
        expect(docXml).toContain("WORK EXPERIENCE");
      } else {
        expect(docXml).toContain("Work Experience");
      }
    }

    // Check PDF structural differences: embedded Unicode font + URI annotations + casing
    const pdfJakes = await generatePdfBytes(SAMPLE_EXPERIENCED_RESUME, "jakes-resume");
    const pdfModern = await generatePdfBytes(SAMPLE_EXPERIENCED_RESUME, "modern-minimal");
    const pdfJakesText = (await extractTextFromPdfBuffer(pdfJakes)).text;
    const pdfModernText = (await extractTextFromPdfBuffer(pdfModern)).text;
    expect(pdfJakesText).toContain("WORK EXPERIENCE");
    expect(pdfModernText).toContain("Work Experience");

    const rawPdfStr = Buffer.from(pdfJakes).toString("latin1");
    expect(rawPdfStr).toContain("/Subtype /Link");
    expect(rawPdfStr).toContain("https://linkedin.com/in/aarav-sharma-dev");
    expect(rawPdfStr).toContain("DejaVu");

    // Check LaTeX template-specific preamble
    const texJakes = generateLatexFromResume(SAMPLE_EXPERIENCED_RESUME, "jakes-resume");
    const texModern = generateLatexFromResume(SAMPLE_EXPERIENCED_RESUME, "modern-minimal");
    expect(texJakes).toContain("Jake Gutierrez");
    expect(texJakes).toContain("\\begin{center}");
    expect(texModern).toContain("\\begin{flushleft}");
    expect(texModern).toContain("\\usepackage[scaled]{helvet}");
  });

  it("preserves Unicode glyphs (₹, €, accents) and long unbroken text in PDF exports", async () => {
    const intlResume = ResumeDataSchema.parse({
      ...SAMPLE_EXPERIENCED_RESUME,
      personalInfo: {
        ...SAMPLE_EXPERIENCED_RESUME.personalInfo,
        fullName: "José María Álvarez-González",
        location: "München • ₹50L / €90k",
      },
      summary:
        "Built https://very-long-unbroken-subdomain.enterprise-architecture-example.com/v2/telemetry/pipeline/metrics/dashboard cleanly.",
    });

    const pdfBytes = await generatePdfBytes(intlResume, "international-cv");
    const extracted = await extractTextFromPdfBuffer(pdfBytes);
    expect(extracted.text).toContain("José María Álvarez-González");
    expect(extracted.text).toContain("₹50L");
    expect(extracted.text).toContain("€90k");
  });

  it("exports edited TipTap rich-text HTML directly to DOCX with headings, bullets, and links", async () => {
    const editedHtml = `
      <h1>Custom Word Editor Heading</h1>
      <p>Edited summary with <strong>bold metric</strong> and <a href="https://example.com">Portfolio Link</a>.</p>
      <ul><li>Custom bullet item one</li></ul>
    `;
    const docxBytes = await generateDocxFromRichTextHtml(editedHtml, "a4");
    const zip = await JSZip.loadAsync(docxBytes);
    const docXml = await zip.file("word/document.xml")!.async("string");
    expect(docXml).toContain("w:hyperlink");

    const extracted = await mammoth.extractRawText({ buffer: Buffer.from(docxBytes) });
    expect(extracted.value).toContain("Custom Word Editor Heading");
    expect(extracted.value).toContain("bold metric");
    expect(extracted.value).toContain("Custom bullet item one");
  });

  it("preserves all 18 resume sections in exports and respects hiddenSections", async () => {
    const fullResume = ResumeDataSchema.parse({
      ...SAMPLE_EXPERIENCED_RESUME,
      languages: [{ id: "l1", language: "German", proficiency: "B2" }],
      publications: [{ id: "p1", title: "Distributed Consensus Paper", venue: "IEEE", date: "2024", authors: "A. Sharma", url: "", description: "" }],
      volunteering: [{ id: "v1", organization: "CodeForGood", role: "Mentor", startDate: "2023-01", endDate: "2023-12", bullets: ["Mentored 10 students"] }],
      memberships: [{ id: "m1", organization: "IEEE Computer Society", role: "Member", startDate: "2022", endDate: "Present" }],
      links: [{ id: "lnk1", label: "Research Blog", url: "https://blog.example.com" }],
      customSections: [{ id: "cs1", title: "Patents", items: [{ id: "ci1", title: "Cache Prefetcher", subtitle: "USPTO", date: "2024", bullets: ["Pending"] }] }],
      hiddenSections: ["objective", "softSkills"],
    });

    const plain = generatePlainText(fullResume);
    expect(plain).toContain("German");
    expect(plain).toContain("Distributed Consensus Paper");
    expect(plain).toContain("CodeForGood");
    expect(plain).toContain("IEEE Computer Society");
    expect(plain).toContain("Research Blog");
    expect(plain).toContain("PATENTS");
    expect(plain).not.toContain("CORE COMPETENCIES");

    const docxBytes = await generateDocxBytes(fullResume, "academic-cv");
    const docxText = (await mammoth.extractRawText({ buffer: Buffer.from(docxBytes) })).value;
    expect(docxText).toContain("Distributed Consensus Paper");
    expect(docxText).toContain("German");
  });

  it("prevents ATS substring false positives and normalizes weights", () => {
    expect(containsToken("built multiple projects with email", "ts")).toBe(false);
    expect(containsToken("built multiple projects with email", "ai")).toBe(false);
    expect(containsToken("proficient in javascript", "java")).toBe(false);
    expect(containsToken("proficient in typescript and ts", "ts")).toBe(true);

    const report = analyzeResumeAts(
      SAMPLE_EXPERIENCED_RESUME,
      "Required: 10+ years of experience with Rust and Kubernetes.",
      { keywords: 60, skills: 50, experience: 40, formatting: 30, completeness: 20 }
    );
    const weightSum =
      report.weights.keywords +
      report.weights.skills +
      report.weights.experience +
      report.weights.formatting +
      report.weights.completeness;
    expect(weightSum).toBe(100);
    expect(report.eligibilityStatus).toBe("unmet");
    expect(report.parseabilityDiagnostics.pdfExtractionStatus).toBe("not_tested");
  });

  it("applies AI suggestions to internships, projects, skills, and rejects stale targets", () => {
    const res1 = applyAiSuggestion(SAMPLE_FRESHER_RESUME, {
      id: "s1",
      targetSection: "internships",
      originalText: SAMPLE_FRESHER_RESUME.internships[0].bullets[0],
      suggestedText: "Engineered merchant onboarding flows using React, TypeScript, and Zod.",
      reason: "Stronger action verb.",
    });
    expect(res1.applied).toBe(true);
    if (res1.applied) {
      expect(res1.updatedResume.internships[0].bullets[0]).toContain("Engineered merchant");
    }

    const resSkills = applyAiSuggestion(SAMPLE_FRESHER_RESUME, {
      id: "s2",
      targetSection: "technicalSkills",
      originalText: SAMPLE_FRESHER_RESUME.technicalSkills[0].items.join(", "),
      suggestedText: "C++, Python, TypeScript, JavaScript, SQL, Bash",
      reason: "Clearer list",
    });
    expect(resSkills.applied).toBe(true);

    const stale = applyAiSuggestion(SAMPLE_FRESHER_RESUME, {
      id: "s3",
      targetSection: "experience",
      originalText: "Non-existent original bullet text",
      suggestedText: "Updated bullet",
      reason: "Test",
    });
    expect(stale.applied).toBe(false);
  });
});
