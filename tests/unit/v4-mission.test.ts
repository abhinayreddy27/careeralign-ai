import { describe, expect, it } from "vitest";
import { parseJobDescription } from "@/lib/ats/jd-parser";
import {
  analyzeRejectionPatterns,
  applySafeGrammarAndFormattingFixes,
  computeApplicationFunnel,
  evaluateApplicationReadiness,
  evaluateWritingQuality,
  generateRecruiterReview,
  parseRejectionEmail,
  recommendTemplateForCandidateAndJd,
} from "@/lib/career/v4-engines";
import { generateTruthfulSummaryForTarget } from "@/lib/career/toolkit";
import { MasterProfileSchema } from "@/lib/schema/master-profile";
import {
  SAMPLE_EXPERIENCED_RESUME,
  SAMPLE_FRESHER_RESUME,
} from "@/lib/schema/resume";

describe("CareerAlign AI V4 — Mission Get Hired 2027 Engines", () => {
  it("extracts universal JD metadata and classifies explicitly required vs preferred skills", () => {
    const jd = `
      Senior Cloud Security Engineer
      FinGuard Technologies
      Location: Hyderabad (Hybrid)
      Full-time | Work authorization required for India

      Requirements:
      - 5+ years of experience in cybersecurity, SIEM, and AWS.
      - Bachelor's degree in Computer Science.
      - Minimum CGPA 7.5/10 and 2022–2024 batch eligible; no active backlogs.

      Preferred:
      - Experience with Kubernetes and Terraform.
    `;
    const parsed = parseJobDescription(jd);
    expect(parsed.jobTitle).toBe("Senior Cloud Security Engineer");
    expect(parsed.companyName).toBe("FinGuard Technologies");
    expect(parsed.workMode).toBe("Hybrid");
    expect(parsed.employmentType).toBe("Full-time");
    expect(parsed.seniority).toBe("Senior");
    expect(parsed.cgpaThreshold).toContain("7.5");
    expect(parsed.requiredTechnicalSkills).toContain("SIEM");
    expect(parsed.requiredTechnicalSkills).toContain("AWS");
    expect(parsed.preferredTechnicalSkills).toContain("Kubernetes");
  });

  it("warns truthfully on mismatched fresher qualifications without fabricating skills or dates", () => {
    const seniorJd = `
      Staff Security Architect
      GlobalBank Corp
      Requirements:
      - 8+ years of experience with SIEM, Splunk, and Kubernetes.
      - Master's degree required.
      - Minimum CGPA 9.5/10.
    `;
    const parsed = parseJobDescription(seniorJd);
    const master = MasterProfileSchema.parse({
      personalInfo: SAMPLE_FRESHER_RESUME.personalInfo,
      education: SAMPLE_FRESHER_RESUME.education,
      careerPreferences: { activeBacklogs: "none", workAuthorization: "India Citizen" },
    });

    const readiness = evaluateApplicationReadiness(SAMPLE_FRESHER_RESUME, parsed, seniorJd, master);
    expect(readiness.readinessState).toBe("mandatory_not_met");
    expect(readiness.unmetCount).toBeGreaterThanOrEqual(2);

    const summary = generateTruthfulSummaryForTarget(
      SAMPLE_FRESHER_RESUME,
      parsed.jobTitle,
      ["SIEM", "Splunk", "Kubernetes"]
    );
    expect(summary).not.toContain("SIEM");
    expect(summary).not.toContain("Splunk");
    expect(summary).not.toContain("8+ years");
  });

  it("evaluates human writing quality, performs safe punctuation/dedup fixes, and generates recruiter review", () => {
    const cloned = structuredClone(SAMPLE_EXPERIENCED_RESUME);
    cloned.summary = "results-driven professional using synergy  ..  ";
    cloned.technicalSkills[1].items.push("TypeScript"); // duplicate across categories

    const quality = evaluateWritingQuality(cloned);
    expect(quality.issues.some((i) => i.rule === "generic_opener")).toBe(true);
    expect(quality.issues.some((i) => i.rule === "buzzword")).toBe(true);
    expect(quality.repeatedSkills).toContain("TypeScript");

    const { updated, changesApplied } = applySafeGrammarAndFormattingFixes(cloned);
    expect(changesApplied.length).toBeGreaterThan(0);
    expect(updated.summary).not.toContain("..");

    const parsed = parseJobDescription("Backend Engineer\nRequired: TypeScript, PostgreSQL.");
    const readiness = evaluateApplicationReadiness(updated, parsed, "Required: TypeScript, PostgreSQL.");
    const review = generateRecruiterReview(updated, parsed, readiness, evaluateWritingQuality(updated));
    expect(review.strengths.length).toBeGreaterThan(0);
    expect(review.recruiterQuestions.length).toBeGreaterThan(0);
    expect(review.disclaimer).toContain("Does not represent");

    const tpl = recommendTemplateForCandidateAndJd(SAMPLE_FRESHER_RESUME, parsed);
    expect(["indian-fresher", "jakes-fresher"]).toContain(tpl.templateId);
  });

  it("parses rejection emails honestly without inventing reasons for generic templates and computes safe funnels", () => {
    const genericMsg = `
      Thank you for applying to the Software Engineer position at Horizon Labs.
      Due to the high volume of applications, we have decided to move forward with other candidates.
      We wish you the best in your search.
    `;
    const parsedGeneric = parseRejectionEmail(genericMsg);
    expect(parsedGeneric.employer).toBe("Horizon Labs");
    expect(parsedGeneric.jobTitle).toBe("Software Engineer");
    expect(parsedGeneric.stage).toBe("rejected_before_interview");
    expect(parsedGeneric.isGenericTemplate).toBe(true);
    expect(parsedGeneric.explicitReason).toContain("no specific rejection reason");

    const patterns = analyzeRejectionPatterns([
      { stage: "rejected_before_interview", missingSkills: ["Kubernetes", "Docker"] },
      { stage: "rejected_before_interview", missingSkills: ["Kubernetes"] },
      { stage: "assessment_unsuccessful", missingSkills: ["SQL"] },
    ]);
    expect(patterns.totalRecorded).toBe(3);
    expect(patterns.topMissingSkillsInUnsuccessful[0]).toEqual({ skill: "Kubernetes", count: 2 });

    const emptyFunnel = computeApplicationFunnel([], []);
    expect(emptyFunnel.applications).toBe(0);
    expect(emptyFunnel.shortlistRatePct).toBeNull();

    const populatedFunnel = computeApplicationFunnel(
      [{ status: "applied" }, { status: "interview_scheduled" }, { status: "offer_received" }],
      [{ stage: "assessment_invitation" }]
    );
    expect(populatedFunnel.applications).toBe(3);
    expect(populatedFunnel.interviews).toBe(1);
    expect(populatedFunnel.offers).toBe(1);
  });
});
