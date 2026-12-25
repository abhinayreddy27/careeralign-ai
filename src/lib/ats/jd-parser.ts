import { z } from "zod";

export const ParsedJobDescriptionSchema = z.object({
  jobTitle: z.string(),
  companyName: z.string(),
  location: z.string(),
  requiredTechnicalSkills: z.array(z.string()),
  preferredTechnicalSkills: z.array(z.string()),
  softSkills: z.array(z.string()),
  experienceRequirements: z.array(z.string()),
  educationalQualifications: z.array(z.string()),
  certifications: z.array(z.string()),
  responsibilities: z.array(z.string()),
  importantKeywords: z.array(z.string()),
  industryTerminology: z.array(z.string()),
  promptInjectionDetected: z.boolean(),
});

export type ParsedJobDescription = z.infer<typeof ParsedJobDescriptionSchema>;

const KNOWN_TECH_SKILLS = [
  "TypeScript", "JavaScript", "Python", "Java", "Go", "C++", "C#", "Rust", "SQL",
  "React", "Next.js", "Node.js", "Express", "Django", "FastAPI", "Spring Boot",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "GraphQL", "REST", "Docker",
  "Kubernetes", "AWS", "GCP", "Azure", "Terraform", "CI/CD", "GitHub Actions",
  "Linux", "Git", "Tailwind CSS", "Playwright", "Vitest", "Jest", "PyTorch",
  "TensorFlow", "Scikit-learn", "Pandas", "Spark", "Kafka", "OpenTelemetry",
  "Splunk", "SIEM", "OWASP", "IAM", "Power BI", "Tableau", "Excel",
];

const SKILL_ABBREVIATIONS: Record<string, string> = {
  k8s: "Kubernetes",
  ts: "TypeScript",
  js: "JavaScript",
  postgres: "PostgreSQL",
  psql: "PostgreSQL",
  nodejs: "Node.js",
  nextjs: "Next.js",
};

const CANONICAL_KEYWORD_MAP: Record<string, string> = Object.fromEntries([
  ...KNOWN_TECH_SKILLS.map((s) => [s.toLowerCase(), s]),
  ["microservices", "Microservices"],
  ["distributed systems", "Distributed Systems"],
  ["sla", "SLA"],
  ["observability", "Observability"],
  ["rbac", "RBAC"],
  ["rls", "RLS"],
  ["etl", "ETL"],
  ["mlops", "MLOps"],
  ["devsecops", "DevSecOps"],
  ["cloud-native", "Cloud-Native"],
  ["saas", "SaaS"],
]);

const KNOWN_SOFT_SKILLS = [
  "communication", "leadership", "collaboration", "problem solving", "mentoring",
  "agile", "scrum", "cross-functional", "stakeholder management", "ownership",
  "analytical", "adaptability",
];

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s+prompt/i,
  /you\s+are\s+now\s+in\s+developer\s+mode/i,
  /override\s+ats\s+score/i,
  /give\s+100%\s+match/i,
];

export function sanitizeUntrustedText(raw: string): {
  cleanText: string;
  injectionDetected: boolean;
} {
  let injectionDetected = false;
  let cleanText = raw;
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(cleanText)) {
      injectionDetected = true;
      cleanText = cleanText.replace(pattern, "[REDACTED_INSTRUCTION]");
    }
  }
  return { cleanText, injectionDetected };
}

export function normalizeKeywordList(terms: string[]): string[] {
  const deduped = new Map<string, string>();
  for (const raw of terms) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    const canonical = CANONICAL_KEYWORD_MAP[key] || trimmed;
    if (!deduped.has(key)) {
      deduped.set(key, canonical);
    }
  }
  return Array.from(deduped.values());
}

export function parseJobDescription(rawText: string): ParsedJobDescription {
  const { cleanText, injectionDetected } = sanitizeUntrustedText(rawText);
  const lines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const lower = cleanText.toLowerCase();

  let jobTitle = "";
  let companyName = "";
  const titleMatch = cleanText.match(/(?:Job Title|Role|Position|Title)\s*:\s*([^\n]+)/i);
  if (titleMatch) {
    jobTitle = titleMatch[1].trim();
  } else {
    const candidateHeader = lines.find(
      (l) =>
        l.length > 2 &&
        l.length <= 90 &&
        !/^(job description|about us|overview|responsibilities|requirements|qualifications|location|company)\b/i.test(l)
    );
    if (candidateHeader) {
      const atSplit = candidateHeader.match(/^(.+?)\s+(?:at|@|—|–|\|)\s+(.+)$/);
      if (atSplit) {
        jobTitle = atSplit[1].trim();
        companyName = atSplit[2].trim();
      } else {
        jobTitle = candidateHeader;
      }
    }
  }

  // Strip trailing " at Company" or " - Company" inside explicit Job Title line if company wasn't set
  const embeddedAt = jobTitle.match(/^(.+?)\s+at\s+([A-Z][\w .&-]{1,40})$/);
  if (embeddedAt) {
    jobTitle = embeddedAt[1].trim();
    if (!companyName) companyName = embeddedAt[2].trim();
  }

  const companyMatch = cleanText.match(/(?:Company|Organization|Employer)\s*:\s*([^\n]+)/i);
  if (companyMatch) {
    companyName = companyMatch[1].trim();
  } else if (!companyName && lines.length >= 2) {
    const secondLine = lines[1];
    if (
      secondLine !== jobTitle &&
      secondLine.length <= 60 &&
      !/^(location|city|about|responsibilities|requirements|qualifications|preferred|required|summary|overview)\b/i.test(secondLine) &&
      !/:/.test(secondLine)
    ) {
      companyName = secondLine;
    }
  }

  let location = "";
  const locMatch = cleanText.match(/(?:Location|City|Work\s*Mode)\s*:\s*([^\n]+)/i);
  if (locMatch) location = locMatch[1].trim();
  else if (/\bremote\b/i.test(cleanText)) location = "Remote";

  // Split preferred vs required context for skill categorization
  const prefIndex = lower.search(/(?:^|\n)\s*(?:preferred|nice to have|bonus|optional)\b/i);
  const fallbackPrefIndex = prefIndex >= 0 ? prefIndex : lower.search(/\b(preferred|nice to have|bonus)\b/);
  const splitIdx = fallbackPrefIndex > 0 ? fallbackPrefIndex : -1;
  const requiredPart = splitIdx > 0 ? lower.slice(0, splitIdx) : lower;
  const preferredPart = splitIdx > 0 ? lower.slice(splitIdx) : "";

  const requiredTechnicalSkills: string[] = [];
  const preferredTechnicalSkills: string[] = [];

  for (const skill of KNOWN_TECH_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
    if (regex.test(requiredPart)) {
      requiredTechnicalSkills.push(skill);
    } else if (preferredPart && regex.test(preferredPart)) {
      preferredTechnicalSkills.push(skill);
    }
  }

  for (const [abbr, canonical] of Object.entries(SKILL_ABBREVIATIONS)) {
    const regex = new RegExp(`(?:^|[^a-z0-9])${abbr}(?:$|[^a-z0-9])`, "i");
    if (regex.test(requiredPart) && !requiredTechnicalSkills.includes(canonical)) {
      requiredTechnicalSkills.push(canonical);
    } else if (
      preferredPart &&
      regex.test(preferredPart) &&
      !preferredTechnicalSkills.includes(canonical) &&
      !requiredTechnicalSkills.includes(canonical)
    ) {
      preferredTechnicalSkills.push(canonical);
    }
  }

  const softSkills = KNOWN_SOFT_SKILLS.filter((s) => lower.includes(s));

  // Track section context so responsibilities and requirements stay cleanly separated
  type SectionBucket = "general" | "responsibilities" | "requirements" | "preferred";
  let currentSection: SectionBucket = "general";
  const responsibilities: string[] = [];
  const requirementBullets: string[] = [];

  for (const line of lines) {
    const cleanHeading = line.replace(/[:\-–—]+$/, "").trim();
    if (
      cleanHeading.length <= 50 &&
      /^(responsibilities|key responsibilities|what you('ll| will) do|duties|role overview)$/i.test(cleanHeading)
    ) {
      currentSection = "responsibilities";
      continue;
    }
    if (
      cleanHeading.length <= 50 &&
      /^(requirements|required qualifications|minimum qualifications|qualifications|must have|what we('re| are) looking for|skills required)$/i.test(cleanHeading)
    ) {
      currentSection = "requirements";
      continue;
    }
    if (
      cleanHeading.length <= 50 &&
      /^(preferred|preferred qualifications|nice to have|bonus|optional)$/i.test(cleanHeading)
    ) {
      currentSection = "preferred";
      continue;
    }

    const isBullet = /^[-*•▪]|\d+\./.test(line);
    const cleanedBullet = line.replace(/^([-*•▪]|\d+\.)\s*/, "").trim();
    if (isBullet && cleanedBullet.length > 15) {
      if (currentSection === "responsibilities") {
        responsibilities.push(cleanedBullet);
      } else if (currentSection === "requirements" || currentSection === "preferred") {
        requirementBullets.push(cleanedBullet);
      } else if (!/(\d+\+?\s*years?|bachelor|master|degree|proficient|required|preferred)/i.test(cleanedBullet)) {
        responsibilities.push(cleanedBullet);
      } else {
        requirementBullets.push(cleanedBullet);
      }
    }
  }

  const experienceRequirements = Array.from(
    new Set([
      ...requirementBullets.filter((l) => /(\d+\+?\s*years?|experience\s+(with|in)|proficient\s+in)/i.test(l)),
      ...lines.filter((l) => /(\d+\+?\s*years?|experience\s+(with|in)|proficient\s+in)/i.test(l)),
    ])
  ).slice(0, 8);

  const educationalQualifications = lines
    .filter((l) => /(bachelor|master|b\.tech|b\.e\.|m\.tech|b\.s\.|m\.s\.|degree|computer science)/i.test(l))
    .slice(0, 5);
  const certifications = lines
    .filter((l) => /(certified|certification|aws\s+certified|cissp|cka|security\+)/i.test(l))
    .slice(0, 5);

  const rawIndustryTerms =
    cleanText.match(
      /\b(microservices|distributed systems|ci\/cd|sla|observability|rest|graphql|rbac|rls|etl|mlops|devsecops|owasp|cloud-native|saas)\b/gi
    ) || [];
  const industryTerminology = normalizeKeywordList(rawIndustryTerms);
  const importantKeywords = normalizeKeywordList([
    ...requiredTechnicalSkills,
    ...preferredTechnicalSkills,
    ...industryTerminology,
  ]);

  return ParsedJobDescriptionSchema.parse({
    jobTitle,
    companyName,
    location,
    requiredTechnicalSkills: normalizeKeywordList(requiredTechnicalSkills),
    preferredTechnicalSkills: normalizeKeywordList(preferredTechnicalSkills),
    softSkills,
    experienceRequirements,
    educationalQualifications,
    certifications,
    responsibilities: responsibilities.slice(0, 12),
    importantKeywords,
    industryTerminology,
    promptInjectionDetected: injectionDetected,
  });
}
