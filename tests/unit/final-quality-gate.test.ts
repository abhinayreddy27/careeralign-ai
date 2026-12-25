import { describe, it, expect } from "vitest";
import { analyzeResumeAts } from "@/lib/ats/engine";
import { parseJobDescription } from "@/lib/ats/jd-parser";
import { evaluateSkillsWithEvidence } from "@/lib/ats/skill-matcher";
import { applyAiSuggestion } from "@/lib/ai/apply-suggestion";
import { OptimizationResponseSchema } from "@/lib/ai/gemini";
import { classifyProviderError, parseAndValidateAiJson } from "@/lib/ai/provider";
import {
  generateTruthfulCoverLetterDraft,
  generateTruthfulSummaryForTarget,
} from "@/lib/career/toolkit";
import {
  evaluateApplicationReadiness,
  evaluateWritingQuality,
} from "@/lib/career/v4-engines";
import { MasterProfileSchema } from "@/lib/schema/master-profile";
import { ResumeDataSchema, SAMPLE_EXPERIENCED_RESUME, SAMPLE_FRESHER_RESUME } from "@/lib/schema/resume";
import { redactPii } from "@/lib/security/pii-redaction";

const BENCHMARK_PERSONAS = {
  engineeringFresher: SAMPLE_FRESHER_RESUME,
  fresherWithBacklog: ResumeDataSchema.parse({
    ...SAMPLE_FRESHER_RESUME,
    personalInfo: { ...SAMPLE_FRESHER_RESUME.personalInfo, fullName: "Arjun Rao" },
    education: [
      {
        ...SAMPLE_FRESHER_RESUME.education[0],
        gpa: "6.4 / 10.0",
        completionStatus: "pursuing",
      },
    ],
  }),
  experiencedEngineer: SAMPLE_EXPERIENCED_RESUME,
  careerSwitcher: ResumeDataSchema.parse({
    personalInfo: {
      fullName: "Meera Kulkarni",
      headline: "QA Automation Analyst transitioning to Full-Stack Development",
      email: "meera.k@example.com",
      phone: "+91 98111 22334",
      location: "Pune, India",
    },
    summary:
      "Software quality engineer with 3 years of test automation experience building TypeScript Playwright suites and transitioning into web product development.",
    education: [
      {
        id: "edu-cs1",
        institution: "Pune Institute of Computer Technology",
        degree: "B.E.",
        fieldOfStudy: "Information Technology",
        startDate: "2018-08",
        endDate: "2022-05",
        graduationYear: "2022",
        completionStatus: "completed",
        gpa: "8.2 / 10.0",
      },
    ],
    experience: [
      {
        id: "exp-cs1",
        company: "VeriTest Systems",
        role: "Senior QA Automation Engineer",
        startDate: "2022-07",
        endDate: "2025-08",
        bullets: [
          "Automated end-to-end checkout and API regression suites using TypeScript, Playwright, and PostgreSQL fixtures.",
          "Partnered with backend teams to triage REST API latency defects in CI pipelines.",
        ],
      },
    ],
    personalProjects: [
      {
        id: "proj-cs1",
        title: "BudgetTrack Personal Ledger",
        techStack: ["Next.js", "TypeScript", "PostgreSQL"],
        bullets: [
          "Built double-entry expense tracker with server-side validation and CSV export.",
        ],
      },
    ],
    technicalSkills: [
      { id: "tsk-1", category: "Languages", items: ["TypeScript", "JavaScript", "SQL"] },
      { id: "tsk-2", category: "Frameworks & Testing", items: ["Playwright", "Next.js", "PostgreSQL"] },
    ],
  }),
  nonTechnicalFinance: ResumeDataSchema.parse({
    personalInfo: {
      fullName: "Rohan Deshmukh",
      headline: "Financial Operations & FP&A Analyst",
      email: "rohan.d@example.com",
      phone: "+91 97000 11223",
      location: "Mumbai, India",
    },
    summary:
      "Financial analyst experienced in monthly variance reporting, vendor reconciliation, Excel financial modeling, and quarterly budget forecasting.",
    education: [
      {
        id: "edu-fin1",
        institution: "Narsee Monjee College of Commerce",
        degree: "B.Com",
        fieldOfStudy: "Accounting and Finance",
        startDate: "2019-06",
        endDate: "2022-04",
        graduationYear: "2022",
        completionStatus: "completed",
        gpa: "8.5 / 10.0",
      },
    ],
    experience: [
      {
        id: "exp-fin1",
        company: "ClearLedger Advisory",
        role: "Junior Financial Analyst",
        startDate: "2022-06",
        endDate: "2025-09",
        bullets: [
          "Prepared monthly P&L variance schedules and reconciled general ledger accounts across 40 vendor cost centers.",
          "Automated Excel macro cash-flow rollups reducing close-cycle manual entry time.",
        ],
      },
    ],
    technicalSkills: [
      { id: "fin-sk1", category: "Finance Tools", items: ["Excel", "Tally", "SQL", "Power BI"] },
    ],
  }),
  careerGapReturner: ResumeDataSchema.parse({
    personalInfo: {
      fullName: "Neha Sharma",
      headline: "Backend Engineer Returning After Caregiving Break",
      email: "neha.sharma@example.com",
      phone: "+91 99220 44556",
      location: "Hyderabad, India",
    },
    summary:
      "Backend developer returning to full-time engineering following an 18-month family caregiving break, backed by 2 years of Node.js and PostgreSQL API work plus recent open-source contributions.",
    education: [
      {
        id: "edu-gap1",
        institution: "JNTU Hyderabad",
        degree: "B.Tech",
        fieldOfStudy: "Computer Science",
        startDate: "2017-08",
        endDate: "2021-05",
        graduationYear: "2021",
        completionStatus: "completed",
        gpa: "8.1 / 10.0",
      },
    ],
    experience: [
      {
        id: "exp-gap1",
        company: "CloudScale India",
        role: "Software Engineer",
        startDate: "2021-07",
        endDate: "2023-08",
        bullets: [
          "Maintained Node.js REST microservices and PostgreSQL indexing pipelines.",
        ],
      },
    ],
    personalProjects: [
      {
        id: "proj-gap1",
        title: "QueueWatch Telemetry Worker",
        techStack: ["TypeScript", "Node.js", "Docker"],
        bullets: [
          "Refreshed backend engineering skills in 2025 by building a lightweight job queue monitor with Vitest integration tests.",
        ],
      },
    ],
    technicalSkills: [
      { id: "gap-sk1", category: "Backend", items: ["TypeScript", "Node.js", "PostgreSQL", "Docker"] },
    ],
  }),
};

const VARIED_JDS = {
  strictTechJd: `
Company: Nimbus Cloud Systems
Job Title: Backend TypeScript Engineer
Location: Bengaluru, India (Hybrid)
Requirements:
- Minimum 7.5 CGPA and no active backlogs.
- Bachelor's degree in Computer Science.
- Required skills: TypeScript, PostgreSQL, Docker, REST APIs.
- Preferred skills: Kubernetes, Terraform.
- At least 1 year of software engineering experience or internship experience.
`,
  nonTechFinanceJd: `
Company: Horizon Treasury Partners
Job Title: Financial Reporting Analyst
Location: Mumbai, India
Requirements:
- Bachelor's degree in Commerce, Finance, or Accounting.
- Required skills: Excel, SQL, Power BI, financial modeling.
- Preferred skills: Tally, budgeting.
`,
  ambiguousJd: `
We are looking for a versatile builder to join our growing team soon. Help us deliver great customer outcomes and collaborate across teams.
`,
};

describe("Final Quality Gate — Multi-Persona Synthetic Benchmark", () => {
  it("measures ATS parseability, writing quality, and relevance across all 6 personas", () => {
    const metrics = Object.entries(BENCHMARK_PERSONAS).map(([name, resume]) => {
      const targetJd =
        name === "nonTechnicalFinance" ? VARIED_JDS.nonTechFinanceJd : VARIED_JDS.strictTechJd;
      const ats = analyzeResumeAts(resume, targetJd);
      const writing = evaluateWritingQuality(resume);
      return {
        name,
        overallScore: ats.overallScore,
        parseability: ats.documentParseabilityScore,
        jdMatching: ats.jdMatchingScore ?? 0,
        writingScore: writing.score,
        wordCount: writing.wordCount,
      };
    });

    for (const m of metrics) {
      expect(m.overallScore).toBeGreaterThanOrEqual(0);
      expect(m.overallScore).toBeLessThanOrEqual(100);
      expect(m.parseability).toBeGreaterThanOrEqual(50);
      expect(m.writingScore).toBeGreaterThanOrEqual(60);
      expect(m.wordCount).toBeGreaterThan(40);
    }

    const financeOnTech = analyzeResumeAts(
      BENCHMARK_PERSONAS.nonTechnicalFinance,
      VARIED_JDS.strictTechJd
    );
    const financeOnFinance = analyzeResumeAts(
      BENCHMARK_PERSONAS.nonTechnicalFinance,
      VARIED_JDS.nonTechFinanceJd
    );
    expect(financeOnFinance.jdMatchingScore ?? 0).toBeGreaterThan(financeOnTech.jdMatchingScore ?? 0);
  });

  it("flags backlogs and CGPA cutoffs honestly without fabricating eligibility", () => {
    const backlogProfile = MasterProfileSchema.parse({
      personalInfo: BENCHMARK_PERSONAS.fresherWithBacklog.personalInfo,
      education: BENCHMARK_PERSONAS.fresherWithBacklog.education,
      careerPreferences: {
        activeBacklogs: "has_backlogs",
        gradingSystem: "10-point-cgpa",
      },
    });
    const parsedStrict = parseJobDescription(VARIED_JDS.strictTechJd);
    const readiness = evaluateApplicationReadiness(
      BENCHMARK_PERSONAS.fresherWithBacklog,
      parsedStrict,
      VARIED_JDS.strictTechJd,
      backlogProfile
    );

    const backlogCheck = readiness.checks.find((c) => c.id === "backlogs");
    const cgpaCheck = readiness.checks.find((c) => c.id === "cgpa");
    expect(backlogCheck?.status).toBe("unmet");
    expect(cgpaCheck?.status).toBe("unmet");
    expect(readiness.readinessState).toBe("mandatory_not_met");
  });

  it("marks ambiguous JD requirements honestly as unclear", () => {
    const parsedAmbiguous = parseJobDescription(VARIED_JDS.ambiguousJd);
    const readiness = evaluateApplicationReadiness(
      BENCHMARK_PERSONAS.careerGapReturner,
      parsedAmbiguous,
      VARIED_JDS.ambiguousJd
    );
    expect(readiness.unclearCount).toBeGreaterThanOrEqual(3);
  });

  it("introduces zero fabricated skills, employers, or metrics during deterministic tailoring", () => {
    const fresher = BENCHMARK_PERSONAS.engineeringFresher;
    const summary = generateTruthfulSummaryForTarget(fresher, "Cloud Platform Engineer", [
      "Kubernetes",
      "Terraform",
      "TypeScript",
      "PostgreSQL",
      "Docker",
    ]);
    // Candidate does NOT hold Kubernetes or Terraform — must NOT appear in generated summary
    expect(summary).not.toMatch(/Kubernetes|Terraform/i);
    expect(summary).toMatch(/TypeScript|PostgreSQL|Docker/i);
    expect(summary).toMatch(/ZetaPay Labs/);

    const coverLetter = generateTruthfulCoverLetterDraft(
      fresher,
      "Nimbus Cloud Systems",
      "Backend TypeScript Engineer",
      ["TypeScript", "PostgreSQL"]
    );
    expect(coverLetter).toContain("ZetaPay Labs");
    expect(coverLetter).not.toMatch(/10x|99\.9%|guaranteed/i);

    const stale = applyAiSuggestion(fresher, {
      id: "sug-stale",
      targetSection: "experience",
      originalText: "Nonexistent employer bullet",
      suggestedText: "Fabricated employer claim",
      reason: "Stale test",
    });
    expect(stale.applied).toBe(false);
  });
});

describe("Final Quality Gate — AI Resilience, Privacy Redaction & Backup Schema", () => {
  it("handles valid, markdown-fenced, non-JSON, malformed, and schema-invalid AI outputs", () => {
    const valid = parseAndValidateAiJson(
      'Here you go:\n```json\n{"suggestions":[{"id":"1","targetSection":"summary","originalText":"a","suggestedText":"b","reason":"clearer"}],"keywordSuggestions":["TypeScript"],"generalNotes":"ok"}\n```',
      OptimizationResponseSchema
    );
    expect(valid.ok).toBe(true);

    const nonJson = parseAndValidateAiJson("Sorry, I cannot help.", OptimizationResponseSchema);
    expect(nonJson).toEqual({ ok: false, error: "AI returned non-JSON output.", status: 502 });

    const malformed = parseAndValidateAiJson("{bad: json}", OptimizationResponseSchema);
    expect(malformed).toEqual({ ok: false, error: "AI returned malformed JSON.", status: 502 });

    const schemaBad = parseAndValidateAiJson('{"wrong":123}', OptimizationResponseSchema);
    expect(schemaBad).toEqual({
      ok: false,
      error: "AI response failed schema validation.",
      status: 502,
    });
  });

  it("classifies quota exhaustion (429) and timeouts (504) cleanly", () => {
    expect(classifyProviderError(new Error("429 RESOURCE_EXHAUSTED"), "err").status).toBe(429);
    expect(classifyProviderError(new Error("Request timeout aborted"), "err").status).toBe(504);
  });

  it("redacts emails, phones, URL tokens, Bearer tokens, and API keys from feedback", () => {
    const raw =
      "Contact me at candidate.secret@gmail.com or +91 98765 43210; url https://app.test/?token=abc12345&key=xyz; auth Bearer supersecrettoken123; AIzaSyDummyKeyValue1234567890";
    const { sanitized, redactedFields } = redactPii(raw);
    expect(sanitized).not.toContain("candidate.secret@gmail.com");
    expect(sanitized).not.toContain("98765 43210");
    expect(sanitized).not.toContain("abc12345");
    expect(sanitized).not.toContain("supersecrettoken123");
    expect(sanitized).not.toContain("AIzaSyDummyKeyValue1234567890");
    expect(redactedFields).toEqual(
      expect.arrayContaining(["email", "phone", "url_token", "bearer_token", "api_key"])
    );
  });

  it("preserves full resume & master profile integrity through backup schema serialization", () => {
    const roundTrip = ResumeDataSchema.parse(JSON.parse(JSON.stringify(SAMPLE_EXPERIENCED_RESUME)));
    expect(roundTrip.personalInfo.fullName).toBe(SAMPLE_EXPERIENCED_RESUME.personalInfo.fullName);
    expect(roundTrip.experience).toHaveLength(SAMPLE_EXPERIENCED_RESUME.experience.length);
  });
});

describe("Unified Skill Matching Parity (ATS Engine, Readiness Checker & Smart Apply)", () => {
  it("matches REST consistently via RESTful work-experience evidence in both ATS and Readiness Checker", () => {
    const jdWithRest = `
Company: CloudScale Corp
Job Title: Senior Backend Engineer
Required Skills: REST, TypeScript, PostgreSQL, Docker
Preferred Skills: Kubernetes
`;
    const parsedJd = parseJobDescription(jdWithRest);
    expect(parsedJd.requiredTechnicalSkills).toContain("REST");

    const ats = analyzeResumeAts(SAMPLE_EXPERIENCED_RESUME, jdWithRest);
    const readiness = evaluateApplicationReadiness(
      SAMPLE_EXPERIENCED_RESUME,
      parsedJd,
      jdWithRest
    );

    expect(ats.requiredSkillsMissing).not.toContain("REST");
    expect(ats.requiredSkillsMissing).toEqual([]);

    const mandatoryCheck = readiness.checks.find((c) => c.id === "mandatory_skills");
    expect(mandatoryCheck?.status).toBe("met");
    expect(mandatoryCheck?.evidence).toContain("REST");
    expect(mandatoryCheck?.evidence).toContain("FinPulse Technologies");

    const restEvidence = ats.skillEvidence?.find((e) => e.skill === "REST");
    expect(restEvidence?.matched).toBe(true);
    expect(restEvidence?.matchedVariants).toContain("restful");
    expect(restEvidence?.evidenceSources.some((s) => s.includes("FinPulse Technologies"))).toBe(
      true
    );
  });

  it("attributes evidence from skills, work experience, and projects consistently across all personas", () => {
    const customCandidate = ResumeDataSchema.parse({
      personalInfo: {
        fullName: "Kiran Verma",
        email: "kiran@example.com",
        phone: "+91 98100 11223",
        location: "Hyderabad, India",
      },
      summary: "Backend builder focused on API design.",
      technicalSkills: [{ id: "sk-1", category: "Core", items: ["TS"] }],
      experience: [
        {
          id: "exp-1",
          company: "NovaPay",
          role: "Backend Engineer",
          startDate: "2023-01",
          endDate: "2025-01",
          bullets: ["Designed resilient RESTful APIs and automated K8s rollouts."],
        },
      ],
      personalProjects: [
        {
          id: "proj-1",
          title: "LedgerDB",
          techStack: ["Postgres", "Docker"],
          bullets: ["Built schema migrations and local containerized dev workflow."],
        },
      ],
    });

    const jd = `
Required Skills: TypeScript, REST, Kubernetes, PostgreSQL, Docker, Terraform
`;
    const parsedJd = parseJobDescription(jd);
    const ats = analyzeResumeAts(customCandidate, jd);
    const readiness = evaluateApplicationReadiness(customCandidate, parsedJd, jd);
    const direct = evaluateSkillsWithEvidence(
      customCandidate,
      parsedJd.requiredTechnicalSkills,
      parsedJd.preferredTechnicalSkills
    );

    // Every matched required skill agrees across all three checks
    expect(ats.requiredSkillsMissing).toEqual(["Terraform"]);
    expect(direct.missingRequired).toEqual(ats.requiredSkillsMissing);

    const mandatoryCheck = readiness.checks.find((c) => c.id === "mandatory_skills");
    expect(mandatoryCheck?.status).toBe("missing_info");
    expect(mandatoryCheck?.evidence).toContain("Missing 1 mandatory skill(s): Terraform.");

    // Verified section attribution works across Skills, Experience, and Projects
    expect(direct.matchedRequired.find((m) => m.skill === "TypeScript")?.evidenceSources[0]).toMatch(
      /Skills/
    );
    expect(direct.matchedRequired.find((m) => m.skill === "REST")?.evidenceSources[0]).toMatch(
      /Experience \(NovaPay\)/
    );
    expect(direct.matchedRequired.find((m) => m.skill === "Kubernetes")?.evidenceSources[0]).toMatch(
      /Experience \(NovaPay\)/
    );
    expect(direct.matchedRequired.find((m) => m.skill === "PostgreSQL")?.evidenceSources[0]).toMatch(
      /Project \(LedgerDB\)/
    );

    // Summary generation stays strictly factual (includes REST from experience, excludes absent Terraform)
    const generatedSummary = generateTruthfulSummaryForTarget(
      customCandidate,
      "Backend Engineer",
      direct.matchedRequired.map((m) => m.skill)
    );
    expect(generatedSummary).not.toMatch(/Terraform/i);
    expect(generatedSummary).toMatch(/REST|TypeScript|Kubernetes|PostgreSQL/i);
  });
});
