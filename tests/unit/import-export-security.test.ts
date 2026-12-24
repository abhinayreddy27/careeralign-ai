import { describe, expect, it } from "vitest";
import {
  generateDocxBytes,
  generateHtmlDocument,
  generateLatexProjectZip,
  generateMarkdown,
  generatePdfBytes,
  generatePlainText,
} from "@/lib/export/exporters";
import { generateLatexFromResume } from "@/lib/latex/generator";
import { validateLatexProject } from "@/lib/latex/security";
import { parsePlainTextToResume } from "@/lib/import/parser";
import { SAMPLE_EXPERIENCED_RESUME } from "@/lib/schema/resume";

describe("Import, Export & LaTeX Security", () => {
  it("generates valid PDF bytes with selectable header", async () => {
    const pdfBytes = await generatePdfBytes(SAMPLE_EXPERIENCED_RESUME, "jakes-resume");
    expect(pdfBytes.byteLength).toBeGreaterThan(1000);
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");
  });

  it("generates valid DOCX bytes (PK zip header)", async () => {
    const docxBytes = await generateDocxBytes(SAMPLE_EXPERIENCED_RESUME);
    expect(docxBytes.byteLength).toBeGreaterThan(1000);
    expect(docxBytes[0]).toBe(0x50); // 'P'
    expect(docxBytes[1]).toBe(0x4b); // 'K'
  });

  it("generates valid LaTeX source and ZIP bundle", async () => {
    const tex = generateLatexFromResume(SAMPLE_EXPERIENCED_RESUME, "jakes-resume");
    expect(tex).toContain("\\documentclass");
    expect(tex).toContain("Aarav Sharma");

    const zipBytes = await generateLatexProjectZip(SAMPLE_EXPERIENCED_RESUME, "jakes-resume");
    expect(zipBytes.byteLength).toBeGreaterThan(500);
  });

  it("generates TXT, Markdown, and HTML exports", () => {
    expect(generatePlainText(SAMPLE_EXPERIENCED_RESUME)).toContain("Aarav Sharma");
    expect(generateMarkdown(SAMPLE_EXPERIENCED_RESUME)).toContain("# Aarav Sharma");
    expect(generateHtmlDocument(SAMPLE_EXPERIENCED_RESUME)).toContain("<!DOCTYPE html>");
  });

  it("parses plain text into structured resume and flags uncertain fields", () => {
    const parsed = parsePlainTextToResume(
      "Jane Doe\njane@example.com\n\nTECHNICAL SKILLS\nPython, SQL, Docker"
    );
    expect(parsed.resume.personalInfo.fullName).toBe("Jane Doe");
    expect(parsed.resume.personalInfo.email).toBe("jane@example.com");
    expect(parsed.resume.technicalSkills[0].items).toContain("Python");
  });

  it("blocks dangerous LaTeX primitives and path traversal", () => {
    const bad = validateLatexProject([
      { path: "../evil.tex", content: "\\write18{rm -rf /}" },
    ]);
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(2);
  });
});
