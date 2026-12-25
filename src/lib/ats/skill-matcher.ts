import { generatePlainText } from "@/lib/export/text-exporters";
import type { ResumeData } from "@/lib/schema/resume";

export const SYNONYM_MAP: Record<string, string[]> = {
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
  rest: ["restful", "rest api", "rest apis", "restful api", "restful apis"],
  graphql: ["graph ql"],
  "tailwind css": ["tailwindcss", "tailwind"],
  "github actions": ["gh actions"],
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsToken(haystackLower: string, term: string): boolean {
  const lower = term.trim().toLowerCase();
  if (!lower) return false;
  const pattern = new RegExp(
    `(?:^|[^a-z0-9_+#.])${escapeRegex(lower)}(?:$|[^a-z0-9_+#.])`,
    "i"
  );
  return pattern.test(haystackLower);
}

/**
 * Returns the lowercase term plus all symmetric synonyms in its equivalence group.
 */
export function getEquivalentSkillTerms(term: string): string[] {
  const lower = term.trim().toLowerCase();
  if (!lower) return [];
  const terms = new Set<string>([lower]);

  if (SYNONYM_MAP[lower]) {
    for (const alias of SYNONYM_MAP[lower]) {
      terms.add(alias);
    }
  }

  for (const [canonical, aliases] of Object.entries(SYNONYM_MAP)) {
    if (canonical === lower || aliases.includes(lower)) {
      terms.add(canonical);
      for (const alias of aliases) {
        terms.add(alias);
      }
    }
  }

  return Array.from(terms);
}

export function findMatchedTermVariant(haystackLower: string, term: string): string | null {
  const equivalents = getEquivalentSkillTerms(term);
  for (const candidate of equivalents) {
    if (containsToken(haystackLower, candidate)) {
      return candidate;
    }
  }
  return null;
}

export function termMatchesWithSynonyms(haystackLower: string, term: string): boolean {
  return findMatchedTermVariant(haystackLower, term) !== null;
}

export interface SkillEvidenceMatch {
  skill: string;
  matched: boolean;
  matchedVariants: string[];
  evidenceSources: string[];
  primaryCategory: "skills" | "experience" | "projects" | "other" | "none";
}

export interface UnifiedSkillMatchSummary {
  matchedRequired: SkillEvidenceMatch[];
  missingRequired: string[];
  matchedPreferred: SkillEvidenceMatch[];
  missingPreferred: string[];
  allEvidence: SkillEvidenceMatch[];
}

interface EvidenceBucket {
  label: string;
  category: "skills" | "experience" | "projects" | "other";
  textLower: string;
}

function collectVisibleEvidenceBuckets(resume: ResumeData): EvidenceBucket[] {
  const hidden = new Set(resume.hiddenSections);
  const buckets: EvidenceBucket[] = [];

  if (!hidden.has("technicalSkills")) {
    for (const cat of resume.technicalSkills) {
      if (cat.items.length > 0) {
        buckets.push({
          label: cat.category ? `Skills (${cat.category})` : "Technical Skills",
          category: "skills",
          textLower: `${cat.category} ${cat.items.join(" ")}`.toLowerCase(),
        });
      }
    }
  }

  if (!hidden.has("softSkills") && resume.softSkills.length > 0) {
    buckets.push({
      label: "Soft Skills",
      category: "skills",
      textLower: resume.softSkills.join(" ").toLowerCase(),
    });
  }

  if (!hidden.has("experience")) {
    for (const exp of resume.experience) {
      const target = exp.company || exp.role || "Role";
      buckets.push({
        label: `Experience (${target})`,
        category: "experience",
        textLower: [exp.role, exp.company, ...exp.bullets].join(" ").toLowerCase(),
      });
    }
  }

  if (!hidden.has("internships")) {
    for (const intern of resume.internships) {
      const target = intern.company || intern.role || "Internship";
      buckets.push({
        label: `Internship (${target})`,
        category: "experience",
        textLower: [intern.role, intern.company, ...intern.bullets].join(" ").toLowerCase(),
      });
    }
  }

  if (!hidden.has("personalProjects")) {
    for (const proj of resume.personalProjects) {
      buckets.push({
        label: `Project (${proj.title || "Personal Project"})`,
        category: "projects",
        textLower: [proj.title, proj.role, ...proj.techStack, ...proj.bullets]
          .join(" ")
          .toLowerCase(),
      });
    }
  }

  if (!hidden.has("academicProjects")) {
    for (const proj of resume.academicProjects) {
      buckets.push({
        label: `Academic Project (${proj.title || "Academic Project"})`,
        category: "projects",
        textLower: [proj.title, proj.role, ...proj.techStack, ...proj.bullets]
          .join(" ")
          .toLowerCase(),
      });
    }
  }

  if (!hidden.has("summary") && resume.summary.trim()) {
    buckets.push({
      label: "Professional Summary",
      category: "other",
      textLower: resume.summary.toLowerCase(),
    });
  }

  if (!hidden.has("objective") && resume.objective.trim()) {
    buckets.push({
      label: "Career Objective",
      category: "other",
      textLower: resume.objective.toLowerCase(),
    });
  }

  if (!hidden.has("education") && resume.education.length > 0) {
    buckets.push({
      label: "Education & Coursework",
      category: "other",
      textLower: resume.education
        .map((e) => [e.degree, e.fieldOfStudy, ...e.coursework].join(" "))
        .join(" ")
        .toLowerCase(),
    });
  }

  if (!hidden.has("certifications") && resume.certifications.length > 0) {
    buckets.push({
      label: "Certifications",
      category: "other",
      textLower: resume.certifications
        .map((c) => `${c.name} ${c.issuer}`)
        .join(" ")
        .toLowerCase(),
    });
  }

  if (!hidden.has("customSections") && resume.customSections.length > 0) {
    buckets.push({
      label: "Custom Sections",
      category: "other",
      textLower: resume.customSections
        .map((cs) => `${cs.title} ${cs.items.join(" ")}`)
        .join(" ")
        .toLowerCase(),
    });
  }

  return buckets;
}

/**
 * Matches a skill canonically across Skills, Work Experience, Internships,
 * Projects, and other visible resume sections (plus optional extracted text),
 * using the shared ATS synonym rules and returning verified evidence sources.
 */
export function matchSkillWithEvidence(
  resume: ResumeData,
  skill: string,
  extractedOrPlainLower?: string
): SkillEvidenceMatch {
  const buckets = collectVisibleEvidenceBuckets(resume);
  const sources: string[] = [];
  const variants = new Set<string>();
  let primaryCategory: SkillEvidenceMatch["primaryCategory"] = "none";

  const categoryPriority: Record<SkillEvidenceMatch["primaryCategory"], number> = {
    skills: 4,
    experience: 3,
    projects: 2,
    other: 1,
    none: 0,
  };

  for (const bucket of buckets) {
    const variant = findMatchedTermVariant(bucket.textLower, skill);
    if (variant) {
      sources.push(bucket.label);
      variants.add(variant);
      if (categoryPriority[bucket.category] > categoryPriority[primaryCategory]) {
        primaryCategory = bucket.category;
      }
    }
  }

  const normalizedFallback =
    extractedOrPlainLower ?? generatePlainText(resume).toLowerCase();
  const fullVariant = findMatchedTermVariant(normalizedFallback, skill);
  if (fullVariant) {
    variants.add(fullVariant);
    if (sources.length === 0) {
      sources.push("Visible Resume Content");
      primaryCategory = "other";
    }
  }

  return {
    skill,
    matched: variants.size > 0,
    matchedVariants: Array.from(variants),
    evidenceSources: Array.from(new Set(sources)),
    primaryCategory,
  };
}

export function evaluateSkillsWithEvidence(
  resume: ResumeData,
  requiredSkills: string[],
  preferredSkills: string[] = [],
  extractedOrPlainLower?: string
): UnifiedSkillMatchSummary {
  const fallbackLower =
    extractedOrPlainLower ?? generatePlainText(resume).toLowerCase();

  const reqResults = requiredSkills.map((s) =>
    matchSkillWithEvidence(resume, s, fallbackLower)
  );
  const prefResults = preferredSkills.map((s) =>
    matchSkillWithEvidence(resume, s, fallbackLower)
  );

  return {
    matchedRequired: reqResults.filter((r) => r.matched),
    missingRequired: reqResults.filter((r) => !r.matched).map((r) => r.skill),
    matchedPreferred: prefResults.filter((r) => r.matched),
    missingPreferred: prefResults.filter((r) => !r.matched).map((r) => r.skill),
    allEvidence: [...reqResults, ...prefResults],
  };
}
