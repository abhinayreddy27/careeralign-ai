import { type AtsAnalysisReport } from "@/lib/ats/engine";
import {
  evaluateSkillsWithEvidence,
  type SkillEvidenceMatch,
} from "@/lib/ats/skill-matcher";
import type { ParsedJobDescription } from "@/lib/ats/jd-parser";
import { generatePlainText } from "@/lib/export/text-exporters";
import type { MasterProfile } from "@/lib/schema/master-profile";
import type { ResumeData } from "@/lib/schema/resume";

export type ReadinessItemStatus = "met" | "unmet" | "missing_info" | "unclear";
export type OverallReadinessState =
  | "ready_for_review"
  | "improvements_recommended"
  | "eligibility_needs_verification"
  | "mandatory_not_met";

export interface ReadinessCheckItem {
  id: string;
  label: string;
  status: ReadinessItemStatus;
  evidence: string;
  recommendation: string;
}

export interface ApplicationReadinessReport {
  readinessState: OverallReadinessState;
  checks: ReadinessCheckItem[];
  metCount: number;
  unmetCount: number;
  missingInfoCount: number;
  unclearCount: number;
  skillEvidence?: SkillEvidenceMatch[];
  disclaimer: string;
}

function estimateExperienceYears(resume: ResumeData): number {
  const now = new Date();
  const nowMonths = now.getFullYear() * 12 + now.getMonth();
  let totalMonths = 0;
  for (const item of [...resume.experience, ...resume.internships]) {
    const m = item.startDate.match(/^(\d{4})(?:-(\d{2}))?/);
    if (!m) continue;
    const start = Number(m[1]) * 12 + (m[2] ? Number(m[2]) - 1 : 0);
    const endMatch = item.endDate.match(/^(\d{4})(?:-(\d{2}))?/);
    const end =
      item.current || item.endDate.toLowerCase() === "present"
        ? nowMonths
        : endMatch
          ? Number(endMatch[1]) * 12 + (endMatch[2] ? Number(endMatch[2]) - 1 : 0)
          : start;
    if (end >= start) totalMonths += end - start + 1;
  }
  return Number((totalMonths / 12).toFixed(1));
}

function extractNumericScore(raw: string): number | null {
  const m = raw.match(/(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : null;
}

export function evaluateApplicationReadiness(
  resume: ResumeData,
  parsedJd: ParsedJobDescription,
  rawJd: string,
  masterProfile?: MasterProfile | null
): ApplicationReadinessReport {
  const jdLower = rawJd.toLowerCase();
  const checks: ReadinessCheckItem[] = [];

  // 1. Educational qualification
  if (parsedJd.educationalQualifications.length === 0) {
    checks.push({
      id: "education",
      label: "Educational Qualification",
      status: "unclear",
      evidence: "No formal degree or educational prerequisite explicitly stated in the JD.",
      recommendation: "Verify employer job posting for any unstated degree requirements.",
    });
  } else if (resume.education.length === 0) {
    checks.push({
      id: "education",
      label: "Educational Qualification",
      status: "missing_info",
      evidence: `JD mentions: ${parsedJd.educationalQualifications[0]}`,
      recommendation: "Add your verified education degree, institution, and completion status.",
    });
  } else {
    const eduSummary = resume.education
      .map((e) => `${e.degree} ${e.fieldOfStudy} (${e.completionStatus})`)
      .join(", ");
    const requiresMasters = /\bmaster|m\.tech|m\.s\.|mba\b/i.test(
      parsedJd.educationalQualifications.join(" ")
    );
    const hasMasters = resume.education.some((e) =>
      /\b(master|m\.tech|m\.s\.|mba|ph\.?d)\b/i.test(e.degree)
    );
    const requiresBachelors = /\bbachelor|b\.tech|b\.e\.|b\.s\.\b/i.test(
      parsedJd.educationalQualifications.join(" ")
    );
    const hasDegree = resume.education.some((e) => e.degree.trim().length > 0);

    if (requiresMasters && !requiresBachelors && !hasMasters) {
      checks.push({
        id: "education",
        label: "Educational Qualification",
        status: "unmet",
        evidence: `Candidate lists ${eduSummary}; JD specifies postgraduate qualification.`,
        recommendation: "Proceed only if equivalent work experience is acceptable to employer.",
      });
    } else if (hasDegree) {
      checks.push({
        id: "education",
        label: "Educational Qualification",
        status: "met",
        evidence: `Candidate education verified: ${eduSummary}.`,
        recommendation: "Keep institution, field of study, and dates accurate.",
      });
    } else {
      checks.push({
        id: "education",
        label: "Educational Qualification",
        status: "missing_info",
        evidence: "Education entry exists without a specified degree title.",
        recommendation: "Specify your degree/diploma name accurately.",
      });
    }
  }

  // 2. Graduation status & permitted graduation years
  const jdYears = Array.from(new Set(rawJd.match(/\b20(2[0-9]|3[0-2])\b/g) || []));
  if (parsedJd.graduationRequirements.length === 0 && jdYears.length === 0) {
    checks.push({
      id: "graduation",
      label: "Graduation Year & Status",
      status: "unclear",
      evidence: "No graduation year or batch constraint explicitly stated.",
      recommendation: "Display your factual graduation year or expected completion date clearly.",
    });
  } else {
    const candidateYears = resume.education
      .map((e) => e.graduationYear || e.endDate.slice(0, 4))
      .filter((y) => /^\d{4}$/.test(y));
    if (candidateYears.length === 0) {
      checks.push({
        id: "graduation",
        label: "Graduation Year & Status",
        status: "missing_info",
        evidence: `JD mentions batch/graduation criteria (${jdYears.join(", ") || parsedJd.graduationRequirements[0]}).`,
        recommendation: "Fill in your actual graduation year and completion status.",
      });
    } else if (jdYears.length > 0 && !candidateYears.some((y) => jdYears.includes(y))) {
      checks.push({
        id: "graduation",
        label: "Graduation Year & Status",
        status: "unmet",
        evidence: `Candidate graduation year (${candidateYears.join(", ")}) differs from JD batch (${jdYears.join(", ")}).`,
        recommendation: "Do not alter graduation dates; confirm eligibility before applying.",
      });
    } else {
      checks.push({
        id: "graduation",
        label: "Graduation Year & Status",
        status: "met",
        evidence: `Candidate graduation year (${candidateYears.join(", ")}) aligns with JD requirement.`,
        recommendation: "Keep completion status (completed/pursuing/expected) visible.",
      });
    }
  }

  // 3. CGPA threshold
  if (!parsedJd.cgpaThreshold) {
    checks.push({
      id: "cgpa",
      label: "CGPA / Percentage Threshold",
      status: "unclear",
      evidence: "No minimum CGPA or GPA threshold stated in the JD.",
      recommendation: "Include CGPA/GPA only if strong or customary for campus/fresher roles.",
    });
  } else {
    const reqNum = extractNumericScore(parsedJd.cgpaThreshold);
    const candGpaRaw = resume.education.find((e) => e.gpa)?.gpa || "";
    const candNum = extractNumericScore(candGpaRaw);
    if (!candGpaRaw || candNum === null) {
      checks.push({
        id: "cgpa",
        label: "CGPA / Percentage Threshold",
        status: "missing_info",
        evidence: `JD specifies minimum score (${parsedJd.cgpaThreshold}), but resume education lacks GPA/CGPA.`,
        recommendation: "Add your factual GPA/CGPA on its official scale without fabricating.",
      });
    } else if (reqNum !== null && candNum < reqNum) {
      checks.push({
        id: "cgpa",
        label: "CGPA / Percentage Threshold",
        status: "unmet",
        evidence: `Candidate GPA (${candGpaRaw}) appears below stated threshold (${parsedJd.cgpaThreshold}).`,
        recommendation: "Check if equivalent project experience or campus waivers apply.",
      });
    } else {
      checks.push({
        id: "cgpa",
        label: "CGPA / Percentage Threshold",
        status: "met",
        evidence: `Candidate GPA (${candGpaRaw}) meets stated cutoff (${parsedJd.cgpaThreshold}).`,
        recommendation: "Keep original scale noted accurately.",
      });
    }
  }

  // 4. Backlog policy
  if (!/\bbacklog|arrear\b/i.test(rawJd)) {
    checks.push({
      id: "backlogs",
      label: "Active Backlog Policy",
      status: "unclear",
      evidence: "JD does not state a backlog/arrear policy.",
      recommendation: "Verify campus placement eligibility rules if applying via university.",
    });
  } else {
    const status = masterProfile?.careerPreferences?.activeBacklogs || "not_applicable";
    if (status === "none") {
      checks.push({
        id: "backlogs",
        label: "Active Backlog Policy",
        status: "met",
        evidence: "Master Profile indicates no active backlogs.",
        recommendation: "Be prepared to verify academic transcripts.",
      });
    } else if (status === "has_backlogs") {
      checks.push({
        id: "backlogs",
        label: "Active Backlog Policy",
        status: "unmet",
        evidence: "JD restricts active backlogs; Master Profile indicates active backlogs.",
        recommendation: "Never misrepresent backlog status; check employer re-application windows.",
      });
    } else {
      checks.push({
        id: "backlogs",
        label: "Active Backlog Policy",
        status: "missing_info",
        evidence: "JD states a backlog policy, but status is not recorded in Master Profile.",
        recommendation: "Set backlog status accurately in Master Candidate Profile.",
      });
    }
  }

  // 5. Required experience
  const reqYearsMatch = rawJd.match(/(\d+)\+?\s*years?\s+(?:of\s+)?experience/i);
  const candYears = estimateExperienceYears(resume);
  if (!reqYearsMatch) {
    checks.push({
      id: "experience",
      label: "Experience Duration",
      status: "unclear",
      evidence: `No numeric years-of-experience cutoff found; candidate has ~${candYears} yrs.`,
      recommendation: "Emphasize relevant impact or academic/internship projects.",
    });
  } else {
    const reqYears = Number(reqYearsMatch[1]);
    if (candYears >= reqYears) {
      checks.push({
        id: "experience",
        label: "Experience Duration",
        status: "met",
        evidence: `Candidate has ~${candYears} yrs documented experience/internships vs ${reqYears}+ yrs requested.`,
        recommendation: "Keep start/end dates unambiguous (YYYY-MM).",
      });
    } else {
      checks.push({
        id: "experience",
        label: "Experience Duration",
        status: "unmet",
        evidence: `JD requests ${reqYears}+ yrs; candidate resume documents ~${candYears} yrs.`,
        recommendation: "Highlight high-ownership deliverables and projects; verify if experience range is strict.",
      });
    }
  }

  // 6. Mandatory skills (unified with ATS synonym + verified evidence matching)
  const skillSummary = evaluateSkillsWithEvidence(
    resume,
    parsedJd.requiredTechnicalSkills,
    parsedJd.preferredTechnicalSkills
  );
  if (parsedJd.requiredTechnicalSkills.length === 0) {
    checks.push({
      id: "mandatory_skills",
      label: "Mandatory Skills",
      status: "unclear",
      evidence: "No explicit required technical/domain skills detected in structured list.",
      recommendation: "Ensure your key domain competencies are clearly listed.",
    });
  } else {
    const missingReq = skillSummary.missingRequired;
    const matchedSummaryText = skillSummary.matchedRequired
      .slice(0, 6)
      .map((m) =>
        m.evidenceSources.length > 0
          ? `${m.skill} (${m.evidenceSources[0]})`
          : m.skill
      )
      .join(", ");

    if (missingReq.length === 0) {
      checks.push({
        id: "mandatory_skills",
        label: "Mandatory Skills",
        status: "met",
        evidence: `All ${parsedJd.requiredTechnicalSkills.length} detected mandatory skills verified (${matchedSummaryText}).`,
        recommendation: "Back each listed skill with concrete bullet evidence.",
      });
    } else if (missingReq.length <= Math.ceil(parsedJd.requiredTechnicalSkills.length * 0.4)) {
      checks.push({
        id: "mandatory_skills",
        label: "Mandatory Skills",
        status: "missing_info",
        evidence: `Missing ${missingReq.length} mandatory skill(s): ${missingReq.join(", ")}.${
          matchedSummaryText ? ` Verified: ${matchedSummaryText}.` : ""
        }`,
        recommendation: "Add missing skills ONLY if you actually possess them; otherwise log as a skill gap.",
      });
    } else {
      checks.push({
        id: "mandatory_skills",
        label: "Mandatory Skills",
        status: "unmet",
        evidence: `Missing ${missingReq.length}/${parsedJd.requiredTechnicalSkills.length} mandatory skills: ${missingReq.join(", ")}.${
          matchedSummaryText ? ` Verified: ${matchedSummaryText}.` : ""
        }`,
        recommendation: "Evaluate whether to upskill before applying or focus on closer-fit roles.",
      });
    }
  }

  // 7. Required certifications
  if (parsedJd.certifications.length === 0) {
    checks.push({
      id: "certifications",
      label: "Required Certifications",
      status: "unclear",
      evidence: "No certification requirement mentioned in JD.",
      recommendation: "List only verified, active certifications.",
    });
  } else {
    const hasCert = resume.certifications.length > 0;
    checks.push({
      id: "certifications",
      label: "Required Certifications",
      status: hasCert ? "met" : "missing_info",
      evidence: hasCert
        ? `Candidate holds ${resume.certifications.map((c) => c.name).join(", ")}.`
        : `JD mentions certifications (${parsedJd.certifications[0]}), none listed on resume.`,
      recommendation: hasCert
        ? "Verify expiration dates and credential IDs."
        : "Only add certifications you legitimately hold.",
    });
  }

  // 8. Location / Work Authorization
  if (!parsedJd.location && !parsedJd.workAuthorization) {
    checks.push({
      id: "location_auth",
      label: "Location & Work Authorization",
      status: "unclear",
      evidence: "Location or work authorization criteria not explicitly specified.",
      recommendation: "Keep your current city/country clear in header.",
    });
  } else {
    const candAuth = masterProfile?.careerPreferences?.workAuthorization?.trim() || "";
    const prefLocs = masterProfile?.careerPreferences?.preferredLocations || [];
    const needsAuth = Boolean(parsedJd.workAuthorization);
    if (needsAuth && !candAuth) {
      checks.push({
        id: "location_auth",
        label: "Location & Work Authorization",
        status: "missing_info",
        evidence: `JD notes work authorization (${parsedJd.workAuthorization}), missing from Master Profile.`,
        recommendation: "Record your work authorization accurately in Master Profile.",
      });
    } else if (
      parsedJd.location &&
      parsedJd.workMode !== "Remote" &&
      !/remote/i.test(jdLower) &&
      !resume.personalInfo.location &&
      prefLocs.length === 0
    ) {
      checks.push({
        id: "location_auth",
        label: "Location & Work Authorization",
        status: "missing_info",
        evidence: `JD specifies location (${parsedJd.location}), but candidate location is blank.`,
        recommendation: "Add your city/country or relocation preference.",
      });
    } else {
      checks.push({
        id: "location_auth",
        label: "Location & Work Authorization",
        status: "met",
        evidence: `Location (${resume.personalInfo.location || prefLocs.join(", ") || "noted"}) and authorization info present.`,
        recommendation: "Confirm relocation/hybrid feasibility before applying.",
      });
    }
  }

  const metCount = checks.filter((c) => c.status === "met").length;
  const unmetCount = checks.filter((c) => c.status === "unmet").length;
  const missingInfoCount = checks.filter((c) => c.status === "missing_info").length;
  const unclearCount = checks.filter((c) => c.status === "unclear").length;

  let readinessState: OverallReadinessState = "ready_for_review";
  if (unmetCount > 0) readinessState = "mandatory_not_met";
  else if (missingInfoCount >= 2) readinessState = "eligibility_needs_verification";
  else if (missingInfoCount === 1) readinessState = "improvements_recommended";

  return {
    readinessState,
    checks,
    metCount,
    unmetCount,
    missingInfoCount,
    unclearCount,
    skillEvidence: skillSummary.allEvidence,
    disclaimer:
      "Candidate-side readiness check based solely on provided resume/profile facts vs stated JD text. Never a hiring decision.",
  };
}

export interface WritingQualityIssue {
  severity: "warning" | "info";
  rule: string;
  message: string;
  autoFixable: boolean;
}

export interface WritingQualityReport {
  score: number;
  issues: WritingQualityIssue[];
  repeatedVerbs: string[];
  repeatedSkills: string[];
  wordCount: number;
}

const GENERIC_AI_OPENERS = [
  /results-driven professional/i,
  /highly motivated individual/i,
  /dynamic team player/i,
  /passionate self-starter/i,
  /seeking a challenging role where i can utilize my skills/i,
];

const BUZZWORDS = [
  "synergy",
  "rockstar",
  "ninja",
  "guru",
  "thought leader",
  "leverage synergies",
  "best-of-breed",
];

export function evaluateWritingQuality(resume: ResumeData): WritingQualityReport {
  const issues: WritingQualityIssue[] = [];
  const plain = generatePlainText(resume);
  const words = plain.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const summaryText = resume.summary.trim() || resume.objective.trim();
  if (GENERIC_AI_OPENERS.some((p) => p.test(summaryText))) {
    issues.push({
      severity: "warning",
      rule: "generic_opener",
      message: "Summary or objective uses a generic cliché opener. Lead with your factual specialization and core tools.",
      autoFixable: false,
    });
  }

  for (const bz of BUZZWORDS) {
    if (new RegExp(`\\b${bz}\\b`, "i").test(plain)) {
      issues.push({
        severity: "info",
        rule: "buzzword",
        message: `Remove empty buzzword "${bz}" and replace with concrete work you performed.`,
        autoFixable: false,
      });
    }
  }

  if (/\s{2,}/.test(resume.summary) || /\.\./.test(resume.summary)) {
    issues.push({
      severity: "info",
      rule: "spacing_punctuation",
      message: "Summary contains extra spaces or repeated punctuation.",
      autoFixable: true,
    });
  }

  const allBullets = [
    ...resume.experience.flatMap((e) => e.bullets),
    ...resume.internships.flatMap((i) => i.bullets),
    ...resume.academicProjects.flatMap((p) => p.bullets),
    ...resume.personalProjects.flatMap((p) => p.bullets),
  ];

  const verbCounts = new Map<string, number>();
  let vagueCount = 0;
  let longSentenceCount = 0;
  let punctuationFixNeeded = false;

  for (const b of allBullets) {
    const trimmed = b.trim();
    if (!trimmed) continue;
    const firstWord = trimmed.replace(/^[^a-zA-Z]+/, "").split(/\s+/)[0]?.toLowerCase() || "";
    if (firstWord) verbCounts.set(firstWord, (verbCounts.get(firstWord) || 0) + 1);
    if (trimmed.split(/\s+/).length < 6) vagueCount++;
    if (trimmed.split(/\s+/).length > 36) longSentenceCount++;
    if (/\s{2,}/.test(b) || !/[.!?]$/.test(trimmed)) punctuationFixNeeded = true;
  }

  const repeatedVerbs = Array.from(verbCounts.entries())
    .filter(([, count]) => count >= 3)
    .map(([v]) => v);

  if (repeatedVerbs.length > 0) {
    issues.push({
      severity: "info",
      rule: "repeated_verbs",
      message: `Repeated opening bullet verbs (${repeatedVerbs.join(", ")}). Vary action verbs naturally.`,
      autoFixable: false,
    });
  }
  if (vagueCount > 0) {
    issues.push({
      severity: "warning",
      rule: "vague_bullets",
      message: `${vagueCount} bullet point(s) are very short (< 6 words). State what you built, tools used, and verified outcome.`,
      autoFixable: false,
    });
  }
  if (longSentenceCount > 0) {
    issues.push({
      severity: "info",
      rule: "complex_sentences",
      message: `${longSentenceCount} bullet(s) exceed 36 words; split or tighten for scannability.`,
      autoFixable: false,
    });
  }
  if (punctuationFixNeeded) {
    issues.push({
      severity: "info",
      rule: "bullet_punctuation",
      message: "Some bullets have inconsistent trailing punctuation or double spaces.",
      autoFixable: true,
    });
  }

  // Repeated skills check
  const seenSkills = new Map<string, string>();
  const repeatedSkills: string[] = [];
  for (const cat of resume.technicalSkills) {
    for (const s of cat.items) {
      const k = s.trim().toLowerCase();
      if (!k) continue;
      if (seenSkills.has(k) && !repeatedSkills.includes(s.trim())) {
        repeatedSkills.push(s.trim());
      } else {
        seenSkills.set(k, s.trim());
      }
    }
  }
  if (repeatedSkills.length > 0) {
    issues.push({
      severity: "warning",
      rule: "repeated_skills",
      message: `Duplicate technical skills detected (${repeatedSkills.join(", ")}). Deduplicate across categories.`,
      autoFixable: true,
    });
  }

  if (wordCount > 900 && resume.formatting.pageMode === "one-page") {
    issues.push({
      severity: "warning",
      rule: "excessive_length",
      message: `Resume word count (${wordCount}) exceeds a clean 1-page limit. Switch to multi-page or deprioritize older bullets.`,
      autoFixable: false,
    });
  }

  const penalty = issues.reduce((acc, i) => acc + (i.severity === "warning" ? 8 : 4), 0);
  return {
    score: Math.max(20, 100 - penalty),
    issues,
    repeatedVerbs,
    repeatedSkills,
    wordCount,
  };
}

/**
 * Applies strictly safe, non-substantive grammar/whitespace/punctuation/deduplication
 * fixes without altering dates, employers, skills, or factual meaning.
 */
export function applySafeGrammarAndFormattingFixes(resume: ResumeData): {
  updated: ResumeData;
  changesApplied: string[];
} {
  const next = structuredClone(resume);
  const changesApplied: string[] = [];

  const cleanSentence = (s: string): string => {
    const trimmed = s.replace(/\s{2,}/g, " ").replace(/\.{2,}/g, ".").trim();
    if (!trimmed) return "";
    const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
  };

  if (next.summary.trim()) {
    const fixedSummary = cleanSentence(next.summary);
    if (fixedSummary !== next.summary) {
      next.summary = fixedSummary;
      changesApplied.push("Normalized spacing and sentence punctuation in Professional Summary.");
    }
  }

  let bulletFixes = 0;
  const fixBulletList = (bullets: string[]) =>
    bullets.map((b) => {
      const f = cleanSentence(b);
      if (f !== b) bulletFixes++;
      return f;
    });

  next.experience.forEach((e) => {
    e.bullets = fixBulletList(e.bullets);
  });
  next.internships.forEach((i) => {
    i.bullets = fixBulletList(i.bullets);
  });
  next.personalProjects.forEach((p) => {
    p.bullets = fixBulletList(p.bullets);
  });
  next.academicProjects.forEach((p) => {
    p.bullets = fixBulletList(p.bullets);
  });
  if (bulletFixes > 0) {
    changesApplied.push(`Cleaned whitespace/punctuation on ${bulletFixes} resume bullet(s).`);
  }

  // Deduplicate repeated skills case-insensitively across skill categories
  const seenSkillKeys = new Set<string>();
  let removedDupes = 0;
  next.technicalSkills = next.technicalSkills.map((cat) => ({
    ...cat,
    items: cat.items.filter((item) => {
      const key = item.trim().toLowerCase();
      if (!key) return false;
      if (seenSkillKeys.has(key)) {
        removedDupes++;
        return false;
      }
      seenSkillKeys.add(key);
      return true;
    }),
  }));
  if (removedDupes > 0) {
    changesApplied.push(`Deduplicated ${removedDupes} repeated technical skill entry(ies).`);
  }

  return { updated: next, changesApplied };
}

export interface RecruiterReviewReport {
  strengths: string[];
  weaknesses: string[];
  recruiterQuestions: string[];
  suggestedImprovements: string[];
  uncertainties: string[];
  disclaimer: string;
}

export function generateRecruiterReview(
  resume: ResumeData,
  parsedJd: ParsedJobDescription | undefined,
  readiness: ApplicationReadinessReport,
  writing: WritingQualityReport
): RecruiterReviewReport {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recruiterQuestions: string[] = [];
  const suggestedImprovements: string[] = [];
  const uncertainties: string[] = [];

  if (resume.summary.trim().length > 40) {
    strengths.push("Opening summary quickly communicates candidate focus and background.");
  } else {
    weaknesses.push("Missing a clear 2–3 line professional summary or career objective at the top.");
  }

  const totalExpEntries = resume.experience.length + resume.internships.length;
  const totalProjects = resume.personalProjects.length + resume.academicProjects.length;
  if (totalExpEntries > 0) {
    strengths.push(`Documents ${totalExpEntries} work/internship role(s) with chronological timeline.`);
  }
  if (totalProjects > 0) {
    strengths.push(`Includes ${totalProjects} verifiable project(s) demonstrating hands-on implementation.`);
  }
  if (totalExpEntries === 0 && totalProjects === 0) {
    weaknesses.push("Neither work/internship experience nor projects are listed; recruiters need concrete work evidence.");
  }

  const missingMetricBullets = [
    ...resume.experience.flatMap((e) => e.bullets),
    ...resume.personalProjects.flatMap((p) => p.bullets),
  ].filter((b) => !/\d+[%+xX]?/.test(b));
  if (missingMetricBullets.length > 0) {
    suggestedImprovements.push(
      "Where you have real verified numbers (users served, latency improvement, scale), add them to bullets rather than leaving scope vague."
    );
  }

  if (writing.issues.length > 0) {
    suggestedImprovements.push(...writing.issues.slice(0, 3).map((i) => i.message));
  }

  if (readiness.unmetCount > 0) {
    readiness.checks
      .filter((c) => c.status === "unmet")
      .forEach((c) => weaknesses.push(`${c.label}: ${c.evidence}`));
  }
  if (readiness.missingInfoCount > 0) {
    readiness.checks
      .filter((c) => c.status === "missing_info")
      .forEach((c) => uncertainties.push(`${c.label}: ${c.evidence}`));
  }

  recruiterQuestions.push(
    "Walk through the toughest technical or operational problem you solved in your most recent role or project.",
    "Why is your background a strong fit for this specific role compared to generalist applicants?"
  );
  if (parsedJd && parsedJd.requiredTechnicalSkills.length > 0) {
    recruiterQuestions.push(
      `How have you applied ${parsedJd.requiredTechnicalSkills.slice(0, 3).join(", ")} in a production or evaluated project?`
    );
  }
  if (resume.fresherMode || resume.experience.length === 0) {
    recruiterQuestions.push(
      "How did you test, deploy, or collaborate on your final-year or capstone project?"
    );
  }

  return {
    strengths,
    weaknesses,
    recruiterQuestions,
    suggestedImprovements,
    uncertainties,
    disclaimer:
      "Independent candidate-side review highlighting readability and evidence clarity. Does not represent any specific employer's hiring decision.",
  };
}

export function recommendTemplateForCandidateAndJd(
  resume: ResumeData,
  parsedJd?: ParsedJobDescription
): { templateId: string; reason: string } {
  const industry = parsedJd?.industry || "";
  const seniority = parsedJd?.seniority || "";
  if (resume.fresherMode || seniority === "Internship" || seniority === "Fresher / Entry-Level") {
    return {
      templateId: resume.experience.length === 0 ? "indian-fresher" : "jakes-fresher",
      reason: "Prioritizes education, coursework, projects, and internships at the top for fresher/internship roles.",
    };
  }
  if (seniority === "Lead / Principal / Executive") {
    return { templateId: "executive", reason: "Structured for senior/leadership scope and measurable impact." };
  }
  if (industry === "Cybersecurity") {
    return { templateId: "cybersecurity", reason: "Emphasizes security skills, compliance, and certifications." };
  }
  if (industry === "Cloud & DevOps") {
    return { templateId: "cloud-engineer", reason: "Highlights cloud infrastructure, IaC, and reliability." };
  }
  if (industry === "Data & Analytics") {
    return { templateId: "data-analyst", reason: "Highlights SQL, analytics, and experimentation outcomes." };
  }
  if (industry === "Software Development") {
    return { templateId: "jakes-resume", reason: "Crisp single-column ATS-proven layout for software engineering." };
  }
  return { templateId: "traditional-ats", reason: "Universal single-column ATS-friendly layout suitable across industries." };
}

export interface FinalApplicationReport {
  targetCompany: string;
  targetRole: string;
  readinessState: OverallReadinessState;
  observedResults: {
    beforeAtsScore: number;
    afterAtsScore: number;
    pdfValidation: string;
    docxValidation: string;
    writingScore: number;
  };
  verifiedStrengths: string[];
  mandatoryStatusSummary: string[];
  preferredMatches: string[];
  missingInformation: string[];
  skillGaps: string[];
  changesPerformed: string[];
  recommendedNextSteps: string[];
  unknownEmployerDecisions: string[];
}

export function buildFinalApplicationReport(params: {
  parsedJd?: ParsedJobDescription;
  readiness: ApplicationReadinessReport;
  writing: WritingQualityReport;
  beforeReport: AtsAnalysisReport;
  afterReport: AtsAnalysisReport;
  changesPerformed: string[];
}): FinalApplicationReport {
  const { parsedJd, readiness, writing, beforeReport, afterReport, changesPerformed } = params;
  return {
    targetCompany: parsedJd?.companyName || "Target Employer",
    targetRole: parsedJd?.jobTitle || "Target Role",
    readinessState: readiness.readinessState,
    observedResults: {
      beforeAtsScore: beforeReport.overallScore,
      afterAtsScore: afterReport.overallScore,
      pdfValidation: `${afterReport.parseabilityDiagnostics.pdfExtractionStatus} (${afterReport.parseabilityDiagnostics.pdfExtractedChars} chars)`,
      docxValidation: `${afterReport.parseabilityDiagnostics.docxExtractionStatus} (${afterReport.parseabilityDiagnostics.docxExtractedChars} chars)`,
      writingScore: writing.score,
    },
    verifiedStrengths: readiness.checks
      .filter((c) => c.status === "met")
      .map((c) => `${c.label}: ${c.evidence}`),
    mandatoryStatusSummary: readiness.checks.map(
      (c) => `[${c.status.toUpperCase()}] ${c.label}: ${c.evidence}`
    ),
    preferredMatches: parsedJd
      ? parsedJd.preferredTechnicalSkills.filter((s) => !afterReport.preferredSkillsMissing.includes(s))
      : [],
    missingInformation: readiness.checks
      .filter((c) => c.status === "missing_info")
      .map((c) => `${c.label}: ${c.recommendation}`),
    skillGaps: [
      ...afterReport.requiredSkillsMissing,
      ...afterReport.preferredSkillsMissing,
    ],
    changesPerformed,
    recommendedNextSteps: [
      "Review all accepted resume edits carefully to confirm every date, skill, and project claim is accurate.",
      ...readiness.checks
        .filter((c) => c.status === "unmet" || c.status === "missing_info")
        .slice(0, 3)
        .map((c) => c.recommendation),
    ],
    unknownEmployerDecisions: [
      "Actual employer shortlisting rules, applicant pool volume, internal referrals, and unstated cutoffs remain unknown.",
      "ATS compatibility estimates are internal diagnostics and never guarantee interviews or offers.",
    ],
  };
}

// ==========================================
// REJECTION INTELLIGENCE & OUTCOME LOOP
// ==========================================

export type RejectionOutcomeCategory =
  | "no_response"
  | "rejected_before_interview"
  | "assessment_invitation"
  | "assessment_unsuccessful"
  | "interview_invitation"
  | "interview_unsuccessful"
  | "offer"
  | "withdrawn";

export interface ParsedRejectionEmail {
  employer: string;
  jobTitle: string;
  applicationDate: string;
  rejectionDate: string;
  stage: RejectionOutcomeCategory;
  explicitReason: string;
  isGenericTemplate: boolean;
  possibleContributingFactors: string[];
  unknownReasons: string[];
}

export function parseRejectionEmail(rawEmail: string): ParsedRejectionEmail {
  const text = rawEmail.trim();
  const lower = text.toLowerCase();

  const employerMatch =
    text.match(/Thank you for applying (?:to|for)[^.\n]*?\bat\s+([A-Z][A-Za-z0-9 ,&-]{1,40}?)(?=[.\n,]|$)/i) ||
    text.match(/(?:Team at|from|Company:|Organization:)\s+([A-Z][A-Za-z0-9 ,&-]{1,40}?)(?=[.\n,]|$)/) ||
    text.match(/Thank you for applying to\s+([A-Z][A-Za-z0-9 ,&-]{1,40}?)(?=[.\n,]|$)/i);
  const employer = employerMatch ? employerMatch[1].trim() : "";

  const roleMatch =
    text.match(/(?:position of|role of|to the|for the|for our)\s+([A-Za-z0-9 /+()-]{3,60}?)(?:\s+(?:position|role|at|team|\.|,))/i) ||
    text.match(/(?:Job Title|Role|Position)\s*:\s*([^\n]+)/i);
  const jobTitle = roleMatch ? roleMatch[1].trim() : "";

  const dateMatches = text.match(/\b(20\d{2}-\d{2}-\d{2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+20\d{2})\b/gi) || [];
  const applicationDate = dateMatches[0] || "";
  const rejectionDate = dateMatches[1] || dateMatches[0] || "";

  let stage: RejectionOutcomeCategory = "rejected_before_interview";
  if (/\b(congratulations|offer letter|pleased to offer)\b/i.test(lower)) {
    stage = "offer";
  } else if (/\b(invite you to|schedule an? interview|next round interview)\b/i.test(lower)) {
    stage = "interview_invitation";
  } else if (/\b(invite you to|online assessment|coding challenge|hackerrank|codility)\b/i.test(lower)) {
    stage = "assessment_invitation";
  } else if (/\b(after (your|the) interview|following your interview|interview stage)\b/i.test(lower)) {
    stage = "interview_unsuccessful";
  } else if (/\b(after (the )?(assessment|coding test|technical test))\b/i.test(lower)) {
    stage = "assessment_unsuccessful";
  } else if (/\b(withdrawn)\b/i.test(lower)) {
    stage = "withdrawn";
  }

  let explicitReason = "";
  if (/\b(position has been filled|role is closed|hiring freeze|budget)\b/i.test(lower)) {
    explicitReason = "Employer stated role was filled, closed, or paused.";
  } else if (/\b(visa|work authorization|sponsorship)\b/i.test(lower)) {
    explicitReason = "Employer cited work authorization / sponsorship constraints.";
  } else if (/\b(years of experience|more experienced candidates)\b/i.test(lower)) {
    explicitReason = "Employer cited experience level compared to other applicants.";
  } else if (/\b(cgpa|gpa|academic criteria|graduation year)\b/i.test(lower)) {
    explicitReason = "Employer cited academic or graduation batch criteria.";
  }

  const isGenericTemplate =
    !explicitReason ||
    /\b(high volume of applications|moved forward with other candidates|not a reflection|keep your resume on file)\b/i.test(
      lower
    );

  if (!explicitReason) {
    explicitReason = "Generic employer message — no specific rejection reason was disclosed.";
  }

  const possibleContributingFactors: string[] = [];
  if (stage === "rejected_before_interview") {
    possibleContributingFactors.push(
      "Could reflect resume-to-JD skill alignment, timing of application, experience cutoff, or applicant pool size."
    );
  } else if (stage === "assessment_unsuccessful") {
    possibleContributingFactors.push(
      "Focus preparation on timed coding/SQL/role assessment speed and edge-case accuracy."
    );
  } else if (stage === "interview_unsuccessful") {
    possibleContributingFactors.push(
      "Review project deep-dives, system explanations, and STAR behavioral examples."
    );
  }

  const unknownReasons = [
    "Internal candidate volume, timing relative to closing date, and unstated recruiter preferences are not observable from generic emails.",
  ];

  return {
    employer,
    jobTitle,
    applicationDate,
    rejectionDate,
    stage,
    explicitReason,
    isGenericTemplate,
    possibleContributingFactors,
    unknownReasons,
  };
}

export interface RejectionCorrelationSummary {
  totalRecorded: number;
  byStage: Record<RejectionOutcomeCategory, number>;
  topMissingSkillsInUnsuccessful: Array<{ skill: string; count: number }>;
  note: string;
}

export function analyzeRejectionPatterns(
  records: Array<{ stage: RejectionOutcomeCategory; missingSkills: string[] }>
): RejectionCorrelationSummary {
  const byStage: Record<RejectionOutcomeCategory, number> = {
    no_response: 0,
    rejected_before_interview: 0,
    assessment_invitation: 0,
    assessment_unsuccessful: 0,
    interview_invitation: 0,
    interview_unsuccessful: 0,
    offer: 0,
    withdrawn: 0,
  };
  const skillFreq = new Map<string, number>();

  for (const r of records) {
    byStage[r.stage] = (byStage[r.stage] || 0) + 1;
    if (
      r.stage === "rejected_before_interview" ||
      r.stage === "assessment_unsuccessful" ||
      r.stage === "interview_unsuccessful"
    ) {
      for (const s of r.missingSkills) {
        const clean = s.trim();
        if (!clean) continue;
        skillFreq.set(clean, (skillFreq.get(clean) || 0) + 1);
      }
    }
  }

  const topMissingSkillsInUnsuccessful = Array.from(skillFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([skill, count]) => ({ skill, count }));

  return {
    totalRecorded: records.length,
    byStage,
    topMissingSkillsInUnsuccessful,
    note:
      records.length < 3
        ? "Insufficient data (< 3 recorded outcomes) to identify reliable recurring patterns. Correlations do not imply causation."
        : "Patterns reflect recurring gaps observed across your saved records; correlation does not prove employer causation.",
  };
}

export interface ApplicationFunnelMetrics {
  applications: number;
  shortlists: number;
  assessments: number;
  interviews: number;
  offers: number;
  shortlistRatePct: number | null;
  interviewRatePct: number | null;
  offerRatePct: number | null;
}

export function computeApplicationFunnel(
  apps: Array<{ status: string }>,
  rejections: Array<{ stage: RejectionOutcomeCategory }>
): ApplicationFunnelMetrics {
  const activeApplied = apps.filter((a) =>
    ["applied", "screening", "interview_scheduled", "offer_received", "rejected"].includes(a.status)
  ).length;
  const totalApps = Math.max(activeApplied, apps.length);

  const assessments =
    rejections.filter((r) =>
      ["assessment_invitation", "assessment_unsuccessful"].includes(r.stage)
    ).length + apps.filter((a) => a.status === "screening").length;

  const interviews =
    apps.filter((a) => a.status === "interview_scheduled").length +
    rejections.filter((r) =>
      ["interview_invitation", "interview_unsuccessful"].includes(r.stage)
    ).length;

  const offers =
    apps.filter((a) => a.status === "offer_received").length +
    rejections.filter((r) => r.stage === "offer").length;

  const shortlists = Math.max(assessments + interviews + offers, 0);

  return {
    applications: totalApps,
    shortlists,
    assessments,
    interviews,
    offers,
    shortlistRatePct: totalApps > 0 ? Math.round((shortlists / totalApps) * 100) : null,
    interviewRatePct: totalApps > 0 ? Math.round((interviews / totalApps) * 100) : null,
    offerRatePct: totalApps > 0 ? Math.round((offers / totalApps) * 100) : null,
  };
}
