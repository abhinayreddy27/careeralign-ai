import { describe, expect, it } from "vitest";
import { sanitizeRichTextHtml } from "@/lib/security/html-sanitize";
import { isPrivateOrReservedIp, validatePublicHttpUrl } from "@/lib/security/sanitize";
import {
  generateRecruiterOutreach,
  generateTruthfulCoverLetterDraft,
} from "@/lib/career/toolkit";
import { MasterProfileSchema } from "@/lib/schema/master-profile";
import { SAMPLE_EXPERIENCED_RESUME } from "@/lib/schema/resume";

describe("CareerAlign AI V3 Security, SSRF, Sanitization & Toolkit Tests", () => {
  it("sanitizes XSS vectors from rich-text HTML while preserving valid links and formatting", () => {
    const dirty =
      '<p onclick="alert(1)">Summary</p><script>steal()</script><iframe src="https://evil.com"></iframe><a href="javascript:alert(1)">Bad</a><a href="https://github.com/test">Good</a>';
    const clean = sanitizeRichTextHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("<iframe");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain("<p>Summary</p>");
    expect(clean).toContain('href="https://github.com/test"');
  });

  it("blocks private, loopback, metadata, and non-HTTP URLs against SSRF", () => {
    const blocked = [
      "http://localhost:3000/secret",
      "http://127.0.0.1:8080/admin",
      "http://169.254.169.254/latest/meta-data/",
      "http://10.0.0.5/internal",
      "http://192.168.1.1/",
      "file:///etc/passwd",
      "http://[::1]/",
    ];
    for (const url of blocked) {
      expect(validatePublicHttpUrl(url).ok, `Expected SSRF block for ${url}`).toBe(false);
    }
    expect(isPrivateOrReservedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("8.8.8.8")).toBe(false);
    expect(validatePublicHttpUrl("https://boards.greenhouse.io/example/jobs/123").ok).toBe(true);
  });

  it("generates truthful recruiter outreach and cover letter drafts grounded in candidate facts", () => {
    const outreach = generateRecruiterOutreach(
      SAMPLE_EXPERIENCED_RESUME,
      "Acme Cloud",
      "Staff Engineer"
    );
    expect(outreach).toContain("Aarav Sharma");
    expect(outreach).toContain("Acme Cloud");
    expect(outreach).toContain("TypeScript");

    const letter = generateTruthfulCoverLetterDraft(
      SAMPLE_EXPERIENCED_RESUME,
      "Acme Cloud",
      "Staff Engineer",
      ["TypeScript", "PostgreSQL"]
    );
    expect(letter).toContain("CloudScale Systems");
    expect(letter).toContain("TypeScript, PostgreSQL");
  });

  it("validates MasterProfileSchema extensions including factSources", () => {
    const parsed = MasterProfileSchema.parse({
      personalInfo: SAMPLE_EXPERIENCED_RESUME.personalInfo,
      factSources: [
        {
          section: "experience",
          source: "import",
          approvedAt: new Date().toISOString(),
          note: "Imported from PDF",
        },
      ],
    });
    expect(parsed.factSources).toHaveLength(1);
    expect(parsed.factSources[0].source).toBe("import");
  });
});
