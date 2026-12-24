export interface ResumeTemplateMeta {
  id: string;
  name: string;
  category:
    | "ATS Classic"
    | "Engineering & Tech"
    | "Data & Security"
    | "Fresher & Academic"
    | "Leadership & Modern";
  description: string;
  recommendedRole: string;
  pageFormat: string;
  supportedFormats: string[];
  isAtsFriendly: boolean;
  isPro: boolean;
  licenseName: string;
  attribution: string;
  sourceUrl?: string;
  accentColor: string;
  headerAlignment: "center" | "left";
  sectionStyle: "underline" | "uppercase-rule" | "pill" | "minimal";
  fontPreference: "Inter" | "Georgia" | "Times New Roman" | "Calibri";
}

const DEFAULT_FORMATS = ["PDF", "DOCX", "LaTeX", "HTML", "Markdown", "TXT"];

const ROLE_BY_TEMPLATE: Record<string, string> = {
  "traditional-ats": "All Corporate & Engineering Roles",
  "jakes-resume": "Software & Systems Engineers",
  "jakes-fresher": "CS / Engineering Freshers",
  "harvard-style": "Consulting, Finance & Academia",
  "software-developer": "Full-Stack & Backend Developers",
  cybersecurity: "Security Analysts & AppSec Engineers",
  "cloud-engineer": "Cloud Architects (AWS / GCP / Azure)",
  "devops-engineer": "DevOps, SRE & Platform Engineers",
  "data-analyst": "Data & Business Intelligence Analysts",
  "data-scientist": "Data Scientists & ML Engineers",
  "indian-fresher": "B.Tech / B.E. Campus Placements",
  internship: "Summer / Co-op Intern Applicants",
  "experienced-pro": "Mid-to-Senior Professionals (4–12 yrs)",
  "academic-cv": "Researchers, PhD & Faculty Candidates",
  "modern-minimal": "Product, Design & Tech Leads",
  executive: "VP, Director & Principal Leadership",
  "international-cv": "Europe, UK & APAC Applicants (A4)",
  "biodata-format": "Campus & Formal Biodata Submissions",
};

const RAW_TEMPLATES: Array<
  Omit<ResumeTemplateMeta, "recommendedRole" | "pageFormat" | "supportedFormats">
> = [
  {
    id: "traditional-ats",
    name: "Traditional ATS Resume",
    category: "ATS Classic",
    description:
      "Default single-column ATS-optimized layout with clean hierarchy and zero parsing traps.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#0f172a",
    headerAlignment: "center",
    sectionStyle: "uppercase-rule",
    fontPreference: "Times New Roman",
  },
  {
    id: "jakes-resume",
    name: "Jake's Resume (Original)",
    category: "Engineering & Tech",
    description:
      "Classic single-page LaTeX-inspired engineering resume with tight spacing and crisp rules.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "Jake Gutierrez (github.com/jakegut/resume)",
    sourceUrl: "https://github.com/jakegut/resume",
    accentColor: "#111827",
    headerAlignment: "center",
    sectionStyle: "uppercase-rule",
    fontPreference: "Times New Roman",
  },
  {
    id: "jakes-fresher",
    name: "Jake-Style Fresher Resume",
    category: "Fresher & Academic",
    description:
      "Adapted from Jake's Resume prioritizing education, coursework, internships, and projects.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "Inspired by Jake Gutierrez (github.com/jakegut/resume)",
    sourceUrl: "https://github.com/jakegut/resume",
    accentColor: "#1e293b",
    headerAlignment: "center",
    sectionStyle: "uppercase-rule",
    fontPreference: "Times New Roman",
  },
  {
    id: "harvard-style",
    name: "Harvard-Style Resume",
    category: "ATS Classic",
    description:
      "Traditional academic and consulting format with centered header and clean chronological sections.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#1e293b",
    headerAlignment: "center",
    sectionStyle: "underline",
    fontPreference: "Georgia",
  },
  {
    id: "software-developer",
    name: "Software Developer Resume",
    category: "Engineering & Tech",
    description:
      "Highlights technical stack, production impact metrics, and GitHub/open-source projects.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#1e3a8a",
    headerAlignment: "left",
    sectionStyle: "underline",
    fontPreference: "Inter",
  },
  {
    id: "cybersecurity",
    name: "Cybersecurity Resume",
    category: "Data & Security",
    description:
      "Emphasizes security certifications, compliance, threat detection, and incident response.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#0f766e",
    headerAlignment: "left",
    sectionStyle: "uppercase-rule",
    fontPreference: "Inter",
  },
  {
    id: "cloud-engineer",
    name: "Cloud Engineer Resume",
    category: "Engineering & Tech",
    description:
      "Designed for AWS/GCP/Azure architects, IaC, reliability, and cost-optimization achievements.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#0369a1",
    headerAlignment: "left",
    sectionStyle: "underline",
    fontPreference: "Inter",
  },
  {
    id: "devops-engineer",
    name: "DevOps Engineer Resume",
    category: "Engineering & Tech",
    description:
      "Focused on CI/CD pipelines, Kubernetes, observability, SRE SLAs, and automation.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#334155",
    headerAlignment: "left",
    sectionStyle: "uppercase-rule",
    fontPreference: "Calibri",
  },
  {
    id: "data-analyst",
    name: "Data Analyst Resume",
    category: "Data & Security",
    description:
      "Showcases SQL, BI dashboards, A/B testing, and business KPI impact.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#1d4ed8",
    headerAlignment: "left",
    sectionStyle: "underline",
    fontPreference: "Calibri",
  },
  {
    id: "data-scientist",
    name: "Data Scientist Resume",
    category: "Data & Security",
    description:
      "Structured for ML modeling, experimentation, publications, and production AI pipelines.",
    isAtsFriendly: true,
    isPro: true,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#4338ca",
    headerAlignment: "left",
    sectionStyle: "underline",
    fontPreference: "Inter",
  },
  {
    id: "indian-fresher",
    name: "Indian Engineering Fresher Resume",
    category: "Fresher & Academic",
    description:
      "Tailored for B.Tech/B.E./M.Tech campus placements with CGPA, academic projects, hackathons, and internships.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#1e3a8a",
    headerAlignment: "center",
    sectionStyle: "uppercase-rule",
    fontPreference: "Calibri",
  },
  {
    id: "internship",
    name: "Internship Resume",
    category: "Fresher & Academic",
    description:
      "Compact student format highlighting coursework, technical skills, and hands-on projects.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#0f172a",
    headerAlignment: "center",
    sectionStyle: "underline",
    fontPreference: "Inter",
  },
  {
    id: "experienced-pro",
    name: "Experienced Professional Resume",
    category: "Leadership & Modern",
    description:
      "Balanced multi-role format for 4–12 years of industry experience and cross-functional impact.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#1e293b",
    headerAlignment: "left",
    sectionStyle: "uppercase-rule",
    fontPreference: "Georgia",
  },
  {
    id: "academic-cv",
    name: "Academic CV",
    category: "Fresher & Academic",
    description:
      "Multi-page scholarly CV emphasizing education, publications, research, teaching, and grants.",
    isAtsFriendly: true,
    isPro: true,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#111827",
    headerAlignment: "center",
    sectionStyle: "underline",
    fontPreference: "Georgia",
  },
  {
    id: "modern-minimal",
    name: "Modern Minimal Resume",
    category: "Leadership & Modern",
    description:
      "Clean whitespace-driven typography with subtle accent rules while remaining 100% ATS-parseable.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#2563eb",
    headerAlignment: "left",
    sectionStyle: "minimal",
    fontPreference: "Inter",
  },
  {
    id: "executive",
    name: "Executive Resume",
    category: "Leadership & Modern",
    description:
      "Authoritative layout for VP, Director, and Principal roles focusing on P&L, strategy, and org scale.",
    isAtsFriendly: true,
    isPro: true,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#0f172a",
    headerAlignment: "left",
    sectionStyle: "uppercase-rule",
    fontPreference: "Georgia",
  },
  {
    id: "international-cv",
    name: "International CV (Europe / UK / APAC)",
    category: "Fresher & Academic",
    description:
      "Structured multi-page international CV supporting A4 paper, languages, publications, and international phone/date formats.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#1e3a8a",
    headerAlignment: "left",
    sectionStyle: "underline",
    fontPreference: "Inter",
  },
  {
    id: "biodata-format",
    name: "Structured Biodata / Campus Profile",
    category: "Fresher & Academic",
    description:
      "Formal South Asian / campus placement biodata layout with education, CGPA, languages, and personal details.",
    isAtsFriendly: true,
    isPro: false,
    licenseName: "MIT",
    attribution: "CareerAlign AI",
    accentColor: "#0f172a",
    headerAlignment: "center",
    sectionStyle: "uppercase-rule",
    fontPreference: "Calibri",
  },
];

export const RESUME_TEMPLATES: ResumeTemplateMeta[] = RAW_TEMPLATES.map((t) => ({
  ...t,
  recommendedRole: ROLE_BY_TEMPLATE[t.id] || "General Roles",
  pageFormat:
    t.id === "academic-cv" || t.id === "experienced-pro"
      ? "Multi-Page (A4 & US Letter)"
      : t.id === "international-cv"
        ? "A4 / Multi-Page"
        : "1 Page / Multi-Page (A4 & US Letter)",
  supportedFormats: DEFAULT_FORMATS,
}));

export function getTemplateById(id: string): ResumeTemplateMeta {
  return (
    RESUME_TEMPLATES.find((t) => t.id === id) ?? RESUME_TEMPLATES[0]
  );
}
