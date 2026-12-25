import { z } from "zod";
import { calculateResumeCompleteness, ResumeData } from "@/lib/schema/resume";
import { generatePlainText } from "@/lib/export/text-exporters";
import { ParsedJobDescription, parseJobDescription } from "./jd-parser";

export const AtsWeightsSchema = z.object({
  keywords: z.number().min(0).max(100).default(30),
  skills: z.number().min(0).max(100).default(25),
  experience: z.number().min(0).max(100).default(20),
  formatting: z.number().min(0).max(100).default(15),
  completeness: z.number().min(0).max(100).default(10),
});

export type AtsWeights = z.infer<typeof AtsWeightsSchema>;

const SYNONYM_MAP: Record<string, string[]> = {
  kubernetes: ["k8s"],
  typescript: ["ts"],
  javascript: ["js", "ecmascript"],
  postgresql: ["postgres", "psql"],
  "node.js": ["nodejs", "node"],
  "next.js": ["nextjs"],
  "machine learning": ["ml"],
  "artificial intelligence": ["ai"],
  "amazon web services": ["aws"],
  "google cloud": ["gcp"],
  "ci/cd": ["continuous integration", "continuous delivery"],
  rest: ["restful"],
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsToken(haystackLower: string, term: string): boolean {
  const lower = term.trim().toLowerCase();
  if (!lower) return false;
  const pattern = new RegExp(`(?:^|[^a-z0-9_+#.])${escapeRegex(lower)}(?:$|[^a-z0-9_+#.])`, "i");
  return pattern.test(haystackLower);
}

function termMatchesWithSynonyms(haystackLower: string, term: string): boolean {
  const lower = term.toLowerCase();
  if (containsToken(haystackLower, lower)) return true;
  const syns = SYNONYM_MAP[lower] || [];
  if (syns.some((s) => containsToken(haystackLower, s))) return true;
  for (const [canonical, aliases] of Object.entries(SYNONYM_MAP)) {
    if (aliases.includes(lower) && containsToken(haystackLower, canonical)) return true;
  }
  return false;
}

function normalizeWeights(raw: AtsWeights): AtsWeights {
  const sum = raw.keywords + raw.skills + raw.experience + raw.formatting + raw.completeness;
  if (sum <= 0) {
    return { keywords: 30, skills: 25, experience: 20, formatting: 15, completeness: 10 };
  }
  if (sum === 100) return raw;
  const scale = 100 / sum;
  const keywords = Math.round(raw.keywords * scale);
  const skills = Math.round(raw.skills * scale);
  const experience = Math.round(raw.experience * scale);
  const formatting = Math.round(raw.formatting * scale);
  const completeness = Math.max(0, 100 - (keywords + skills + experience + formatting));
  return { keywords, skills, experience, formatting, completeness };
}

function parseYmToMonths(ym: string): number | null {
  const m = ym.match(/^(\d{4})(?:-(\d{2}))?/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = m[2] ? Number(m[2]) : 1;
  return year * 12 + (month - 1);
}

function calculateExperienceMonths(resume: ResumeData): number {
  const now = new Date();
  const nowMonths = now.getFullYear() * 12 + now.getMonth();
  let total = 0;
  for (const item of [...resume.experience, ...resume.internships]) {
    const start = parseYmToMonths(item.startDate);
    if (start === null) continue;
    const end =
      item.current || item.endDate.toLowerCase() === "present"
        ? nowMonths
        : parseYmToMonths(item.endDate);
    if (end !== null && end >= start) {
      total += end - start + 1;
    }
  }
  return total;
}

export type ExtractionStatus = "passed" | "failed" | "not_tested";
export type EligibilityStatus = "met" | "unmet" | "unknown";

export interface ParseabilityDiagnostics {
  pdfExtractionStatus: ExtractionStatus;
  docxExtractionStatus: ExtractionStatus;
  pdfExtractedChars: number;
  docxExtractedChars: number;
  readingOrderOk: boolean;
  columnRiskDetected: boolean;
  tableRiskDetected: boolean;
  headerFooterRiskDetected: boolean;
  unsupportedChars: string[];
  hiddenTextStatus: "none_detected_in_text" | "suspicious_zero_width_chars";
  plainTextSimulation: string;
}

export interface ActionableAtsFix {
  severity: "critical" | "warning" | "info";
  category: string;
  title: string;
  suggestion: string;
}

export interface BulletQualitySummary {
  totalBullets: number;
  actionVerbRate: number;
  quantifiedRate: number;
  suggestions: string[];
}

export interface AtsAnalysisReport {
  overallScore: number;
  generalQualityScore: number;
  documentParseabilityScore: number;
  jdMatchingScore: number | null;
  jobEligibilityScore: number | null;
  eligibilityStatus: EligibilityStatus;
  experienceYearsEstimated: number;
  hasJobDescription: boolean;
  weights: AtsWeights;
  categoryScores: {
    keywords: { score: number; max: number; explanation: string };
    skills: { score: number; max: number; explanation: string };
    experience: { score: number; max: number; explanation: string };
    formatting: { score: number; max: number; explanation: string };
    completeness: { score: number; max: number; explanation: string };
  };
  matchedKeywords: string[];
  missingKeywords: string[];
  requiredSkillsMissing: string[];
  preferredSkillsMissing: string[];
  formattingProblems: string[];
  dateConsistencyWarnings: string[];
  resumeLengthAssessment: string;
  missingSections: string[];
  contactValidation: { valid: boolean; issues: string[] };
  duplicateContent: string[];
  keywordStuffingWarnings: string[];
  parsingErrors: string[];
  parseabilityDiagnostics: ParseabilityDiagnostics;
  bulletQuality: BulletQualitySummary;
  actionableFixes: ActionableAtsFix[];
  prioritizedRecommendations: string[];
  parsedJd?: ParsedJobDescription;
  disclaimer: string;
}

export function analyzeResumeAts(
  resume: ResumeData,
  rawJobDescription?: string,
  customWeights?: Partial<AtsWeights>,
  exportedPdfText?: string,
  exportedDocxText?: string,
  extractionStatuses?: {
    pdf?: ExtractionStatus;
    docx?: ExtractionStatus;
  }
): AtsAnalysisReport {
  const weights = normalizeWeights(
    AtsWeightsSchema.parse({
      keywords: customWeights?.keywords ?? 30,
      skills: customWeights?.skills ?? 25,
      experience: customWeights?.experience ?? 20,
      formatting: customWeights?.formatting ?? 15,
      completeness: customWeights?.completeness ?? 10,
    })
  );

  const fallbackPlain = generatePlainText(resume).trim();
  const resumeText = (exportedPdfText || fallbackPlain).trim();
  const resumeLower = resumeText.toLowerCase();
  const wordCount = resumeText.split(/\s+/).filter(Boolean).length;

  const pdfStatus: ExtractionStatus =
    extractionStatuses?.pdf ??
    (exportedPdfText !== undefined
      ? exportedPdfText.trim().length >= 30
        ? "passed"
        : "failed"
      : "not_tested");
  const docxStatus: ExtractionStatus =
    extractionStatuses?.docx ??
    (exportedDocxText !== undefined
      ? exportedDocxText.trim().length >= 30
        ? "passed"
        : "failed"
      : "not_tested");

  const contactIssues: string[] = [];
  if (!resume.personalInfo.fullName.trim()) contactIssues.push("Missing full name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(resume.personalInfo.email.trim())) {
    contactIssues.push("Missing or invalid email address");
  }
  if (!resume.personalInfo.phone.trim()) contactIssues.push("Missing phone number");
  if (!resume.personalInfo.location.trim()) contactIssues.push("Missing location");

  const dateConsistencyWarnings: string[] = [];
  for (const exp of [...resume.experience, ...resume.internships]) {
    if (exp.startDate && exp.endDate && !exp.current && exp.endDate !== "Present") {
      if (exp.startDate > exp.endDate && /^\d{4}/.test(exp.startDate) && /^\d{4}/.test(exp.endDate)) {
        dateConsistencyWarnings.push(
          `Start date (${exp.startDate}) is after end date (${exp.endDate}) at ${exp.company || "entry"}.`
        );
      }
    }
    if (!exp.startDate) {
      dateConsistencyWarnings.push(`Missing start date for ${exp.role || exp.company || "experience entry"}.`);
    }
  }

  const allBullets = [
    ...resume.experience.flatMap((e) => e.bullets),
    ...resume.internships.flatMap((i) => i.bullets),
    ...resume.academicProjects.flatMap((p) => p.bullets),
    ...resume.personalProjects.flatMap((p) => p.bullets),
  ]
    .map((b) => b.trim().toLowerCase())
    .filter((b) => b.length > 10);

  const seen = new Set<string>();
  const duplicateContent: string[] = [];
  for (const b of allBullets) {
    if (seen.has(b)) duplicateContent.push(b);
    seen.add(b);
  }

  const keywordStuffingWarnings: string[] = [];
  const tokenCounts: Record<string, number> = {};
  for (const word of resumeLower.split(/[^a-z0-9+#.]+/)) {
    if (word.length < 3) continue;
    tokenCounts[word] = (tokenCounts[word] || 0) + 1;
  }
  for (const [term, count] of Object.entries(tokenCounts)) {
    if (count > 12 && !["and", "the", "for", "with", "from"].includes(term)) {
      keywordStuffingWarnings.push(`"${term}" appears ${count} times (possible keyword stuffing)`);
    }
  }

  const unsupportedMatches = Array.from(
    new Set(fallbackPlain.match(/[\u25A0-\u25FF\u2600-\u26FF\u2700-\u27BF]/g) || [])
  );
  const fullNameLower = resume.personalInfo.fullName.trim().toLowerCase().replace(/\s+/g, " ");
  const normalizedStart = resumeLower.replace(/\s+/g, " ").slice(0, 500);
  const readingOrderOk =
    !fullNameLower || normalizedStart.includes(fullNameLower);
  const columnRiskDetected =
    resumeText.split(/\r?\n/).filter((l) => /\t{2,}|\S\s{8,}\S/.test(l)).length >= 2;
  const tableRiskDetected =
    fallbackPlain.split(/\r?\n/).filter((l) => /^\s*\|.+\|\s*$/.test(l) || (l.match(/\|/g) || []).length >= 3).length >= 2 &&
    fallbackPlain.split(/\r?\n/).filter((l) => /^\|?[\s:-]+\|[\s:-]+/.test(l)).length >= 1;
  const headerFooterRiskDetected = /page\s+\d+\s+of\s+\d+/i.test(resumeText);
  const hasZeroWidth = /[\u200B-\u200D\uFEFF]/.test(resumeText);
  const hiddenTextStatus = hasZeroWidth
    ? "suspicious_zero_width_chars"
    : "none_detected_in_text";

  const parseabilityDeductions =
    (readingOrderOk ? 0 : 15) +
    (columnRiskDetected ? 10 : 0) +
    (tableRiskDetected ? 10 : 0) +
    (headerFooterRiskDetected ? 5 : 0) +
    (hasZeroWidth ? 15 : 0) +
    unsupportedMatches.length * 3 +
    (pdfStatus === "failed" ? 40 : 0) +
    (docxStatus === "failed" ? 25 : 0);

  const documentParseabilityScore = Math.max(0, 100 - parseabilityDeductions);

  const parseabilityDiagnostics: ParseabilityDiagnostics = {
    pdfExtractionStatus: pdfStatus,
    docxExtractionStatus: docxStatus,
    pdfExtractedChars: exportedPdfText !== undefined ? exportedPdfText.length : 0,
    docxExtractedChars: exportedDocxText?.length ?? 0,
    readingOrderOk,
    columnRiskDetected,
    tableRiskDetected,
    headerFooterRiskDetected,
    unsupportedChars: unsupportedMatches,
    hiddenTextStatus,
    plainTextSimulation: resumeText.slice(0, 1500),
  };

  const formattingProblems: string[] = [];
  const parsingErrors: string[] = [];
  if (wordCount < 150) {
    formattingProblems.push("Resume content is very short (< 150 words); add concrete project or role details.");
  }
  if (resume.formatting.pageMode === "one-page" && wordCount > 750) {
    formattingProblems.push("Word count (> 750) may overflow a single page.");
  }
  if (unsupportedMatches.length > 0) {
    formattingProblems.push(`Unsupported decorative symbols detected: ${unsupportedMatches.join(" ")}`);
  }
  if (pdfStatus === "failed") {
    parsingErrors.push("Exported PDF text extraction failed or returned insufficient selectable text.");
  }
  if (docxStatus === "failed") {
    parsingErrors.push("Exported DOCX text extraction failed or returned insufficient text.");
  }
  if (!readingOrderOk) {
    parsingErrors.push("Candidate name did not appear near the top of extracted text (reading-order risk).");
  }

  const resumeLengthAssessment =
    wordCount < 180
      ? `Short (${wordCount} words)`
      : wordCount <= 680
        ? `Optimal for 1 page (${wordCount} words)`
        : `Multi-page length (${wordCount} words)`;

  const completeness = calculateResumeCompleteness(resume);
  const completenessScore = Math.round((completeness.score / 100) * weights.completeness);

  const formattingPenalty =
    formattingProblems.length * 3 +
    contactIssues.length * 2 +
    duplicateContent.length * 2 +
    parsingErrors.length * 5;
  const formattingScore = Math.max(0, weights.formatting - formattingPenalty);

  const bulletCount = allBullets.length;
  const quantifiedBullets = allBullets.filter((b) => /\d+%|\$\d+|\d+\+/.test(b)).length;
  const experienceRatio =
    bulletCount === 0
      ? 0.2
      : Math.min(1, 0.4 + Math.min(0.4, bulletCount * 0.05) + Math.min(0.2, quantifiedBullets * 0.05));
  const generalExperienceScore = Math.round(experienceRatio * weights.experience);

  const experienceMonths = calculateExperienceMonths(resume);
  const experienceYearsEstimated = Number((experienceMonths / 12).toFixed(1));

  const hasJd = Boolean(rawJobDescription && rawJobDescription.trim().length > 20);
  let parsedJd: ParsedJobDescription | undefined;
  let matchedKeywords: string[] = [];
  let missingKeywords: string[] = [];
  let requiredSkillsMissing: string[] = [];
  let preferredSkillsMissing: string[] = [];
  let keywordScore = Math.round(weights.keywords * 0.65);
  let skillsScore = Math.round(weights.skills * 0.65);
  let jdMatchingScore: number | null = null;
  let jobEligibilityScore: number | null = null;
  let eligibilityStatus: EligibilityStatus = "unknown";

  if (hasJd && rawJobDescription) {
    parsedJd = parseJobDescription(rawJobDescription);
    const allJdKeywords = parsedJd.importantKeywords;
    matchedKeywords = allJdKeywords.filter((kw) =>
      termMatchesWithSynonyms(resumeLower, kw)
    );
    missingKeywords = allJdKeywords.filter(
      (kw) => !termMatchesWithSynonyms(resumeLower, kw)
    );

    const kwRatio =
      allJdKeywords.length > 0 ? matchedKeywords.length / allJdKeywords.length : 0.7;
    keywordScore = Math.round(kwRatio * weights.keywords);

    requiredSkillsMissing = parsedJd.requiredTechnicalSkills.filter(
      (s) => !termMatchesWithSynonyms(resumeLower, s)
    );
    preferredSkillsMissing = parsedJd.preferredTechnicalSkills.filter(
      (s) => !termMatchesWithSynonyms(resumeLower, s)
    );

    const totalReq = parsedJd.requiredTechnicalSkills.length;
    const reqMatched = totalReq - requiredSkillsMissing.length;
    const skillRatio = totalReq > 0 ? reqMatched / totalReq : 0.75;
    skillsScore = Math.round(skillRatio * weights.skills);

    jdMatchingScore = Math.round(((kwRatio + skillRatio) / 2) * 100);

    // Evaluate required years & education
    const reqYearsMatch = rawJobDescription.match(/(\d+)\+?\s*years?\s+of\s+experience/i);
    const requiredYears = reqYearsMatch ? Number(reqYearsMatch[1]) : null;
    const yearsMet =
      requiredYears === null ? null : experienceYearsEstimated >= requiredYears;
    const eduMet = resume.education.length > 0;

    if (totalReq === 0 && requiredYears === null) {
      eligibilityStatus = "unknown";
    } else if (requiredSkillsMissing.length === 0 && (yearsMet === null || yearsMet) && eduMet) {
      eligibilityStatus = "met";
    } else {
      eligibilityStatus = "unmet";
    }

    const expFactor = yearsMet === null ? (eduMet ? 0.8 : 0.5) : yearsMet ? 1 : 0.3;
    jobEligibilityScore = Math.round((skillRatio * 0.6 + (eduMet ? 0.2 : 0) + expFactor * 0.2) * 100);
  }

  const generalQualityScore = Math.min(
    100,
    Math.round(
      ((completenessScore + formattingScore + generalExperienceScore) /
        Math.max(1, weights.completeness + weights.formatting + weights.experience)) *
        100
    )
  );

  const overallScore = hasJd
    ? Math.min(
        100,
        keywordScore + skillsScore + generalExperienceScore + formattingScore + completenessScore
      )
    : generalQualityScore;

  const recommendations: string[] = [];
  if (contactIssues.length) {
    recommendations.push(`Fix contact details: ${contactIssues.join(", ")}.`);
  }
  if (dateConsistencyWarnings.length) {
    recommendations.push(`Verify dates: ${dateConsistencyWarnings[0]}`);
  }
  if (requiredSkillsMissing.length) {
    recommendations.push(
      `Mandatory JD skills not found (add only if truthful): ${requiredSkillsMissing.join(", ")}.`
    );
  }
  if (quantifiedBullets < 2 && bulletCount > 0) {
    recommendations.push("Add measurable outcomes (latency %, users served, build time) to existing bullets where truthful.");
  }
  if (duplicateContent.length) {
    recommendations.push("Remove or rephrase duplicate bullet points.");
  }
  if (completeness.missing.length) {
    recommendations.push(`Complete missing resume areas: ${completeness.missing.join(", ")}.`);
  }

  const STRONG_VERBS = new Set([
    "built", "designed", "led", "reduced", "improved", "architected", "implemented",
    "launched", "automated", "optimized", "developed", "created", "managed", "delivered",
    "engineered", "deployed", "scaled", "resolved", "migrated", "streamlined", "mentored",
  ]);
  const actionVerbBullets = allBullets.filter((b) => {
    const firstWord = b.replace(/^[^a-z]+/, "").split(/\s+/)[0] || "";
    return STRONG_VERBS.has(firstWord);
  }).length;
  const actionVerbRate = bulletCount > 0 ? Math.round((actionVerbBullets / bulletCount) * 100) : 0;
  const quantifiedRate = bulletCount > 0 ? Math.round((quantifiedBullets / bulletCount) * 100) : 0;
  const bulletSuggestions: string[] = [];
  if (bulletCount > 0 && actionVerbRate < 60) {
    bulletSuggestions.push("Start more bullets with strong action verbs (Built, Reduced, Led, Designed, Automated).");
  }
  if (bulletCount > 0 && quantifiedRate < 35) {
    bulletSuggestions.push("Quantify truthful impact where known (latency %, users, build times, test coverage).");
  }
  const bulletQuality: BulletQualitySummary = {
    totalBullets: bulletCount,
    actionVerbRate,
    quantifiedRate,
    suggestions: bulletSuggestions,
  };

  const actionableFixes: ActionableAtsFix[] = [];
  if (pdfStatus === "failed" || docxStatus === "failed") {
    actionableFixes.push({
      severity: "critical",
      category: "Extraction",
      title: "Exported document extraction failed",
      suggestion: parsingErrors.filter((e) => e.includes("extraction failed")).join(" "),
    });
  }
  if (!readingOrderOk) {
    actionableFixes.push({
      severity: "warning",
      category: "Reading Order",
      title: "Candidate name not found near top of extracted text",
      suggestion: "Keep contact header at the very top of your single-column layout for clear ATS reading order.",
    });
  }
  if (contactIssues.length) {
    actionableFixes.push({
      severity: "critical",
      category: "Contact Info",
      title: "Incomplete contact details",
      suggestion: `Fix contact details: ${contactIssues.join(", ")}.`,
    });
  }
  if (requiredSkillsMissing.length) {
    actionableFixes.push({
      severity: "warning",
      category: "Skills Gap",
      title: `${requiredSkillsMissing.length} mandatory JD skill(s) not detected`,
      suggestion: `Review missing skills (add only if you genuinely have them): ${requiredSkillsMissing.join(", ")}.`,
    });
  }
  if (dateConsistencyWarnings.length) {
    actionableFixes.push({
      severity: "warning",
      category: "Dates",
      title: "Timeline / date inconsistency",
      suggestion: dateConsistencyWarnings.join(" "),
    });
  }
  if (keywordStuffingWarnings.length) {
    actionableFixes.push({
      severity: "warning",
      category: "Keywords",
      title: "Possible keyword repetition",
      suggestion: keywordStuffingWarnings.join(" "),
    });
  }
  if (bulletSuggestions.length) {
    actionableFixes.push({
      severity: "info",
      category: "Bullet Quality",
      title: "Strengthen bullet phrasing",
      suggestion: bulletSuggestions.join(" "),
    });
  }

  return {
    overallScore,
    generalQualityScore,
    documentParseabilityScore,
    jdMatchingScore,
    jobEligibilityScore,
    eligibilityStatus,
    experienceYearsEstimated,
    hasJobDescription: hasJd,
    weights,
    categoryScores: {
      keywords: {
        score: keywordScore,
        max: weights.keywords,
        explanation: hasJd
          ? `Matched ${matchedKeywords.length} of ${matchedKeywords.length + missingKeywords.length} JD keywords using token-boundary + synonym matching.`
          : "No job description supplied; showing baseline keyword readiness.",
      },
      skills: {
        score: skillsScore,
        max: weights.skills,
        explanation: hasJd
          ? `${requiredSkillsMissing.length} mandatory and ${preferredSkillsMissing.length} preferred skills not found.`
          : "Evaluated based on structured technical skills presence.",
      },
      experience: {
        score: generalExperienceScore,
        max: weights.experience,
        explanation: `${bulletCount} bullets (${quantifiedBullets} quantified), ~${experienceYearsEstimated} yrs experience.`,
      },
      formatting: {
        score: formattingScore,
        max: weights.formatting,
        explanation: `Parseability: ${documentParseabilityScore}/100 (PDF: ${pdfStatus}, DOCX: ${docxStatus}).`,
      },
      completeness: {
        score: completenessScore,
        max: weights.completeness,
        explanation: `Resume completeness is ${completeness.score}%.`,
      },
    },
    matchedKeywords,
    missingKeywords,
    requiredSkillsMissing,
    preferredSkillsMissing,
    formattingProblems,
    dateConsistencyWarnings,
    resumeLengthAssessment,
    missingSections: completeness.missing,
    contactValidation: { valid: contactIssues.length === 0, issues: contactIssues },
    duplicateContent,
    keywordStuffingWarnings,
    parsingErrors,
    parseabilityDiagnostics,
    bulletQuality,
    actionableFixes,
    prioritizedRecommendations: recommendations,
    parsedJd,
    disclaimer:
      "This score is a transparent compatibility estimate based on deterministic checks and actual PDF/DOCX extraction. It is not an official employer-specific ATS score or guarantee of interview selection.",
  };
}
