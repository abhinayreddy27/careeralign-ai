import { z } from "zod";

export const RequirementClassificationSchema = z.enum([
  "explicitly_required",
  "preferred",
  "inferred_suggestion",
  "unknown",
]);

export const ClassifiedRequirementSchema = z.object({
  text: z.string(),
  classification: RequirementClassificationSchema,
  category: z.enum([
    "skill",
    "experience",
    "education",
    "certification",
    "eligibility",
  ]),
});

export const ParsedJobDescriptionSchema = z.object({
  jobTitle: z.string(),
  companyName: z.string(),
  location: z.string(),
  industry: z.string().default("General"),
  seniority: z.string().default("Unspecified"),
  employmentType: z.string().default("Unspecified"),
  workMode: z.string().default("Unspecified"),
  workAuthorization: z.string().default(""),
  applicationDeadline: z.string().default(""),
  graduationRequirements: z.array(z.string()).default([]),
  cgpaThreshold: z.string().default(""),
  requiredTechnicalSkills: z.array(z.string()),
  preferredTechnicalSkills: z.array(z.string()),
  softSkills: z.array(z.string()),
  experienceRequirements: z.array(z.string()),
  educationalQualifications: z.array(z.string()),
  certifications: z.array(z.string()),
  responsibilities: z.array(z.string()),
  importantKeywords: z.array(z.string()),
  industryTerminology: z.array(z.string()),
  classifiedRequirements: z.array(ClassifiedRequirementSchema).default([]),
  promptInjectionDetected: z.boolean(),
});

export type ParsedJobDescription = z.infer<typeof ParsedJobDescriptionSchema>;
export type ClassifiedRequirement = z.infer<typeof ClassifiedRequirementSchema>;

const KNOWN_SKILLS = [
  // Software, Cloud, Data, Security
  "TypeScript", "JavaScript", "Python", "Java", "Go", "C++", "C#", "Rust", "SQL",
  "React", "Next.js", "Node.js", "Express", "Django", "FastAPI", "Spring Boot",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "GraphQL", "REST", "Docker",
  "Kubernetes", "AWS", "GCP", "Azure", "Terraform", "CI/CD", "GitHub Actions",
  "Linux", "Git", "Tailwind CSS", "Playwright", "Vitest", "Jest", "PyTorch",
  "TensorFlow", "Scikit-learn", "Pandas", "Spark", "Kafka", "OpenTelemetry",
  "Splunk", "SIEM", "OWASP", "IAM", "Power BI", "Tableau", "Excel",
  // Non-technical & cross-industry skills
  "SEO", "SEM", "Google Analytics", "CRM", "Salesforce", "HubSpot",
  "Financial Modeling", "Accounting", "Auditing", "KYC", "AML",
  "HRIS", "Recruitment", "Payroll", "Supply Chain", "Six Sigma",
  "ITIL", "Active Directory", "Helpdesk", "HIPAA", "EHR", "Project Management",
];

const SKILL_ABBREVIATIONS: Record<string, string> = {
  k8s: "Kubernetes",
  ts: "TypeScript",
  js: "JavaScript",
  postgres: "PostgreSQL",
  psql: "PostgreSQL",
  nodejs: "Node.js",
  nextjs: "Next.js",
  restful: "REST",
  "rest api": "REST",
  "rest apis": "REST",
  "restful api": "REST",
  "restful apis": "REST",
  tailwindcss: "Tailwind CSS",
};

const CANONICAL_KEYWORD_MAP: Record<string, string> = Object.fromEntries([
  ...KNOWN_SKILLS.map((s) => [s.toLowerCase(), s]),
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
  "analytical", "adaptability", "customer service", "negotiation",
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

function detectIndustry(lower: string): string {
  if (/\b(siem|splunk|owasp|cybersecurity|soc|penetration|iam)\b/.test(lower)) return "Cybersecurity";
  if (/\b(kubernetes|terraform|devops|sre|aws|gcp|azure|cloud)\b/.test(lower)) return "Cloud & DevOps";
  if (/\b(pytorch|tensorflow|tableau|power bi|data analyst|data scientist|etl|mlops)\b/.test(lower)) return "Data & Analytics";
  if (/\b(banking|fintech|kyc|aml|financial modeling|accounting|auditing)\b/.test(lower)) return "Banking & Finance";
  if (/\b(hipaa|ehr|healthcare|clinical|hospital)\b/.test(lower)) return "Healthcare Administration";
  if (/\b(seo|sem|marketing|salesforce|hubspot|crm|quota|b2b sales)\b/.test(lower)) return "Marketing & Sales";
  if (/\b(hris|recruitment|talent acquisition|payroll|human resources)\b/.test(lower)) return "Human Resources";
  if (/\b(supply chain|six sigma|logistics|operations|procurement)\b/.test(lower)) return "Operations";
  if (/\b(helpdesk|itil|active directory|technical support|customer support)\b/.test(lower)) return "IT & Customer Support";
  if (/\b(typescript|react|next\.js|software|backend|frontend|full[- ]stack|api)\b/.test(lower)) return "Software Development";
  return "General";
}

function detectSeniority(titleLower: string, textLower: string): string {
  if (/\bintern(ship)?\b/.test(titleLower)) return "Internship";
  if (/\b(fresher|entry[- ]level|graduate|trainee|junior|associate)\b/.test(titleLower)) return "Fresher / Entry-Level";
  if (/\b(vp|vice president|director|principal|staff|head of|chief)\b/.test(titleLower)) return "Lead / Principal / Executive";
  if (/\b(senior|sr\.?|lead)\b/.test(titleLower)) return "Senior";
  if (/\b(fresher|0-1\s*years?|2026|2027\s*batch|campus)\b/.test(textLower)) return "Fresher / Entry-Level";
  if (/\b(\d+)\+?\s*years?\b/.test(textLower)) {
    const m = textLower.match(/(\d+)\+?\s*years?/);
    const yrs = m ? Number(m[1]) : 0;
    if (yrs >= 5) return "Senior";
    if (yrs >= 2) return "Mid-Level";
  }
  return "Unspecified";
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

  const embeddedAt = jobTitle.match(/^(.+?)\s+at\s+([A-Z][\w .&-]{1,40})$/);
  if (embeddedAt) {
    jobTitle = embeddedAt[1].trim();
    if (!companyName) companyName = embeddedAt[2].trim();
  }

  // Ensure long prose or requirement sentences never leak into jobTitle
  if (jobTitle.length > 75 || /\b(requirements|responsibilities|years of experience|must have)\b/i.test(jobTitle)) {
    const clause = jobTitle.split(/[.;]|requirements:|responsibilities:/i)[0]?.trim() || "";
    jobTitle = clause.slice(0, 75);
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

  const employmentType = /\binternship\b/i.test(lower)
    ? "Internship"
    : /\bpart[- ]time\b/i.test(lower)
      ? "Part-time"
      : /\bcontract\b/i.test(lower)
        ? "Contract"
        : /\bfull[- ]time\b/i.test(lower)
          ? "Full-time"
          : "Unspecified";

  const workMode = /\bhybrid\b/i.test(lower)
    ? "Hybrid"
    : /\bremote\b/i.test(lower)
      ? "Remote"
      : /\bon[- ]site|in[- ]office\b/i.test(lower)
        ? "On-site"
        : "Unspecified";

  const workAuthMatch = cleanText.match(
    /(?:work authorization|visa|eligible to work|citizenship)[^\n.]{0,120}/i
  );
  const workAuthorization = workAuthMatch ? workAuthMatch[0].trim() : "";

  const deadlineMatch = cleanText.match(
    /(?:application\s+deadline|apply\s+by|closing\s+date)\s*[:\-]?\s*([^\n.]{3,50})/i
  );
  const applicationDeadline = deadlineMatch ? deadlineMatch[1].trim() : "";

  const graduationRequirements = lines
    .filter((l) => /(graduat(e|ion)|batch|class of\s*20\d{2}|backlog)/i.test(l))
    .slice(0, 5);

  const cgpaMatch =
    cleanText.match(
      /(?:cgpa|gpa)[^0-9\n]{0,20}(\d(?:\.\d{1,2})?\s*(?:\/\s*(?:10|4(?:\.0)?))?|\d{2}%)/i
    ) ||
    cleanText.match(
      /\b(\d(?:\.\d{1,2})?\s*(?:\/\s*(?:10|4(?:\.0)?))?)\s*\+?\s*(?:cgpa|gpa)\b/i
    );
  const cgpaThreshold = cgpaMatch ? cgpaMatch[1].trim() : "";

  const prefIndex = lower.search(/(?:^|\n)\s*(?:preferred|nice to have|bonus|optional)\b/i);
  const fallbackPrefIndex = prefIndex >= 0 ? prefIndex : lower.search(/\b(preferred|nice to have|bonus)\b/);
  const splitIdx = fallbackPrefIndex > 0 ? fallbackPrefIndex : -1;
  const requiredPart = splitIdx > 0 ? lower.slice(0, splitIdx) : lower;
  const preferredPart = splitIdx > 0 ? lower.slice(splitIdx) : "";

  const requiredTechnicalSkills: string[] = [];
  const preferredTechnicalSkills: string[] = [];

  for (const skill of KNOWN_SKILLS) {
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
    if (
      regex.test(requiredPart) &&
      !requiredTechnicalSkills.includes(canonical)
    ) {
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
    .filter((l) => /(bachelor|master|b\.tech|b\.e\.|m\.tech|b\.s\.|m\.s\.|mba|degree|diploma|computer science)/i.test(l))
    .slice(0, 5);
  const certifications = lines
    .filter((l) => /(certified|certification|aws\s+certified|cissp|cka|security\+|cpa|pmp|shrm)/i.test(l))
    .slice(0, 5);

  const rawIndustryTerms =
    cleanText.match(
      /\b(microservices|distributed systems|ci\/cd|sla|observability|rest|graphql|rbac|rls|etl|mlops|devsecops|owasp|cloud-native|saas)\b/gi
    ) || [];
  const industryTerminology = normalizeKeywordList(rawIndustryTerms);
  const normalizedReqSkills = normalizeKeywordList(requiredTechnicalSkills);
  const normalizedPrefSkills = normalizeKeywordList(preferredTechnicalSkills);
  const importantKeywords = normalizeKeywordList([
    ...normalizedReqSkills,
    ...normalizedPrefSkills,
    ...industryTerminology,
  ]);

  const classifiedRequirements: ClassifiedRequirement[] = [
    ...normalizedReqSkills.map((s) => ({
      text: s,
      classification: "explicitly_required" as const,
      category: "skill" as const,
    })),
    ...normalizedPrefSkills.map((s) => ({
      text: s,
      classification: "preferred" as const,
      category: "skill" as const,
    })),
    ...experienceRequirements.map((r) => ({
      text: r,
      classification: "explicitly_required" as const,
      category: "experience" as const,
    })),
    ...educationalQualifications.map((e) => ({
      text: e,
      classification: "explicitly_required" as const,
      category: "education" as const,
    })),
    ...certifications.map((c) => ({
      text: c,
      classification: /\b(preferred|plus|bonus)\b/i.test(c)
        ? ("preferred" as const)
        : ("explicitly_required" as const),
      category: "certification" as const,
    })),
    ...graduationRequirements.map((g) => ({
      text: g,
      classification: "explicitly_required" as const,
      category: "eligibility" as const,
    })),
  ];

  const industry = detectIndustry(lower);
  const seniority = detectSeniority(jobTitle.toLowerCase(), lower);

  return ParsedJobDescriptionSchema.parse({
    jobTitle,
    companyName,
    location,
    industry,
    seniority,
    employmentType,
    workMode,
    workAuthorization,
    applicationDeadline,
    graduationRequirements,
    cgpaThreshold,
    requiredTechnicalSkills: normalizedReqSkills,
    preferredTechnicalSkills: normalizedPrefSkills,
    softSkills,
    experienceRequirements,
    educationalQualifications,
    certifications,
    responsibilities: responsibilities.slice(0, 12),
    importantKeywords,
    industryTerminology,
    classifiedRequirements,
    promptInjectionDetected: injectionDetected,
  });
}
