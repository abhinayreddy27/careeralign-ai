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

export function parseJobDescription(rawText: string): ParsedJobDescription {
  const { cleanText, injectionDetected } = sanitizeUntrustedText(rawText);
  const lines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const lower = cleanText.toLowerCase();

  let jobTitle = "";
  const titleMatch = cleanText.match(/(?:Job Title|Role|Position)\s*:\s*([^\n]+)/i);
  if (titleMatch) {
    jobTitle = titleMatch[1].trim();
  } else if (lines[0] && lines[0].length < 80) {
    jobTitle = lines[0];
  }

  let companyName = "";
  const companyMatch = cleanText.match(/(?:Company|Organization)\s*:\s*([^\n]+)/i);
  if (companyMatch) companyName = companyMatch[1].trim();

  let location = "";
  const locMatch = cleanText.match(/(?:Location|City)\s*:\s*([^\n]+)/i);
  if (locMatch) location = locMatch[1].trim();
  else if (/\bremote\b/i.test(cleanText)) location = "Remote";

  // Split preferred vs required context
  const prefIndex = lower.search(/preferred|nice to have|bonus|optional/);
  const requiredPart = prefIndex > 0 ? lower.slice(0, prefIndex) : lower;
  const preferredPart = prefIndex > 0 ? lower.slice(prefIndex) : "";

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

  const experienceRequirements = lines.filter((l) =>
    /(\d+\+?\s*years?|experience\s+(with|in)|proficient\s+in)/i.test(l)
  );
  const educationalQualifications = lines.filter((l) =>
    /(bachelor|master|b\.tech|b\.e\.|m\.tech|b\.s\.|m\.s\.|degree|computer science)/i.test(l)
  );
  const certifications = lines.filter((l) =>
    /(certified|certification|aws\s+certified|cissp|cka|security\+)/i.test(l)
  );
  const responsibilities = lines
    .filter((l) => /^[-*•]/.test(l) && l.length > 20)
    .map((l) => l.replace(/^[-*•]\s*/, ""))
    .slice(0, 12);

  const industryTerminology = Array.from(
    new Set(
      (cleanText.match(/\b(microservices|distributed systems|ci\/cd|sla|observability|rest|graphql|rbac|rls|etl|mlops|devsecops|owasp|cloud-native|saas)\b/gi) || [])
        .map((w) => w.toLowerCase())
    )
  );

  const importantKeywords = Array.from(
    new Set([...requiredTechnicalSkills, ...preferredTechnicalSkills, ...industryTerminology])
  );

  return ParsedJobDescriptionSchema.parse({
    jobTitle,
    companyName,
    location,
    requiredTechnicalSkills,
    preferredTechnicalSkills,
    softSkills,
    experienceRequirements: experienceRequirements.slice(0, 8),
    educationalQualifications: educationalQualifications.slice(0, 5),
    certifications: certifications.slice(0, 5),
    responsibilities,
    importantKeywords,
    industryTerminology,
    promptInjectionDetected: injectionDetected,
  });
}
