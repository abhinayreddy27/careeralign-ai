import { describe, expect, it } from "vitest";
import {
  applyMasterProfileToResume,
  detectMasterProfileChanges,
  MasterProfileSchema,
} from "@/lib/schema/master-profile";
import { analyzeResumeAts } from "@/lib/ats/engine";
import {
  buildLearningRoadmap,
  compareResumeAcrossJobs,
  generateApplicationEmail,
  generateFollowUpEmail,
  generateProfessionalBio,
  VERIFIED_CGPA_FORMULAS,
} from "@/lib/career/toolkit";
import {
  formatInternationalPhone,
  formatLocalizedDate,
  MULTILINGUAL_SECTION_TITLES,
} from "@/lib/i18n/formatters";
import { RESUME_TEMPLATES } from "@/lib/templates/registry";
import { SAMPLE_EXPERIENCED_RESUME } from "@/lib/schema/resume";

describe("Advanced Features Regression Suite", () => {
  it("manages Master Candidate Profile and detects fact changes requiring approval", () => {
    const profile = MasterProfileSchema.parse({
      personalInfo: SAMPLE_EXPERIENCED_RESUME.personalInfo,
      education: SAMPLE_EXPERIENCED_RESUME.education,
      experience: SAMPLE_EXPERIENCED_RESUME.experience,
    });
    const modified = {
      ...SAMPLE_EXPERIENCED_RESUME,
      personalInfo: { ...SAMPLE_EXPERIENCED_RESUME.personalInfo, fullName: "Changed Name" },
    };
    const changes = detectMasterProfileChanges(profile, modified);
    expect(changes.length).toBeGreaterThan(0);
    expect(changes[0].field).toBe("Full Name");

    const synced = applyMasterProfileToResume(profile, modified);
    expect(synced.personalInfo.fullName).toBe(profile.personalInfo.fullName);
  });

  it("matches ATS keyword synonyms/abbreviations and separates 4 sub-scores", () => {
    const jd = "Required: k8s, ts, postgres, aws.";
    const report = analyzeResumeAts(SAMPLE_EXPERIENCED_RESUME, jd);
    expect(report.matchedKeywords).toContain("Kubernetes");
    expect(report.matchedKeywords).toContain("TypeScript");
    expect(report.documentParseabilityScore).toBeGreaterThan(80);
    expect(report.jdMatchingScore).toBeTypeOf("number");
    expect(report.jobEligibilityScore).toBeTypeOf("number");
    expect(report.parseabilityDiagnostics.readingOrderOk).toBe(true);
  });

  it("calculates verified CGPA conversions and career toolkit outputs", () => {
    const cbse = VERIFIED_CGPA_FORMULAS.find((f) => f.id === "cbse")!;
    expect(cbse.convert(9.0)).toBe(85.5);

    const roadmap = buildLearningRoadmap(["Terraform", "GraphQL"]);
    expect(roadmap).toHaveLength(2);

    const cmp = compareResumeAcrossJobs(SAMPLE_EXPERIENCED_RESUME, [
      { label: "Role 1", jdText: "Required: TypeScript, React, PostgreSQL" },
    ]);
    expect(cmp[0].overallScore).toBeGreaterThan(60);

    expect(generateApplicationEmail(SAMPLE_EXPERIENCED_RESUME, "Acme", "SWE")).toContain("Acme");
    expect(generateFollowUpEmail(SAMPLE_EXPERIENCED_RESUME, "Acme", "SWE")).toContain("Thank you");
    expect(generateProfessionalBio(SAMPLE_EXPERIENCED_RESUME, true)).toContain("Aarav Sharma");
  });

  it("formats international dates, phone numbers, and includes 18 templates", () => {
    expect(formatLocalizedDate("2025-05", "en")).toContain("2025");
    expect(formatInternationalPhone("+919876543210")).toBe("+91 98765 43210");
    expect(MULTILINGUAL_SECTION_TITLES.de.education).toBe("Ausbildung");
    expect(RESUME_TEMPLATES.length).toBeGreaterThanOrEqual(18);
  });
});
