import { z } from "zod";

export const RESUME_SCHEMA_VERSION = 1;

export const SectionKeySchema = z.enum([
  "personalInfo",
  "summary",
  "objective",
  "education",
  "experience",
  "internships",
  "technicalSkills",
  "softSkills",
  "academicProjects",
  "personalProjects",
  "certifications",
  "achievements",
  "publications",
  "languages",
  "volunteering",
  "memberships",
  "links",
  "customSections",
]);

export type SectionKey = z.infer<typeof SectionKeySchema>;

export const SECTION_LABELS: Record<SectionKey, string> = {
  personalInfo: "Personal Information",
  summary: "Professional Summary",
  objective: "Career Objective",
  education: "Education",
  experience: "Work Experience",
  internships: "Internships",
  technicalSkills: "Technical Skills",
  softSkills: "Soft Skills",
  academicProjects: "Academic Projects",
  personalProjects: "Personal Projects",
  certifications: "Certifications",
  achievements: "Achievements",
  publications: "Publications",
  languages: "Languages",
  volunteering: "Volunteering",
  memberships: "Professional Memberships",
  links: "Links",
  customSections: "Custom Sections",
};

export const LinkItemSchema = z.object({
  id: z.string(),
  label: z.string().default(""),
  url: z.string().default(""),
});

export const PersonalInfoSchema = z.object({
  fullName: z.string().default(""),
  headline: z.string().default(""),
  email: z.string().default(""),
  phone: z.string().default(""),
  location: z.string().default(""),
  linkedin: z.string().default(""),
  github: z.string().default(""),
  portfolio: z.string().default(""),
});

export const EducationItemSchema = z.object({
  id: z.string(),
  institution: z.string().default(""),
  degree: z.string().default(""),
  fieldOfStudy: z.string().default(""),
  location: z.string().default(""),
  startDate: z.string().default(""),
  endDate: z.string().default(""),
  graduationYear: z.string().default(""),
  completionStatus: z
    .enum(["completed", "pursuing", "expected"])
    .default("completed"),
  gpa: z.string().default(""),
  coursework: z.array(z.string()).default([]),
});

export const ExperienceItemSchema = z.object({
  id: z.string(),
  company: z.string().default(""),
  role: z.string().default(""),
  location: z.string().default(""),
  startDate: z.string().default(""),
  endDate: z.string().default(""),
  current: z.boolean().default(false),
  bullets: z.array(z.string()).default([]),
});

export const ProjectItemSchema = z.object({
  id: z.string(),
  title: z.string().default(""),
  role: z.string().default(""),
  techStack: z.array(z.string()).default([]),
  startDate: z.string().default(""),
  endDate: z.string().default(""),
  url: z.string().default(""),
  repoUrl: z.string().default(""),
  bullets: z.array(z.string()).default([]),
});

export const SkillCategorySchema = z.object({
  id: z.string(),
  category: z.string().default("Core"),
  items: z.array(z.string()).default([]),
});

export const CertificationItemSchema = z.object({
  id: z.string(),
  name: z.string().default(""),
  issuer: z.string().default(""),
  issueDate: z.string().default(""),
  expiryDate: z.string().default(""),
  credentialId: z.string().default(""),
  url: z.string().default(""),
});

export const AchievementItemSchema = z.object({
  id: z.string(),
  title: z.string().default(""),
  issuer: z.string().default(""),
  date: z.string().default(""),
  description: z.string().default(""),
});

export const PublicationItemSchema = z.object({
  id: z.string(),
  title: z.string().default(""),
  venue: z.string().default(""),
  date: z.string().default(""),
  authors: z.string().default(""),
  url: z.string().default(""),
  description: z.string().default(""),
});

export const LanguageItemSchema = z.object({
  id: z.string(),
  language: z.string().default(""),
  proficiency: z.string().default("Professional"),
});

export const VolunteeringItemSchema = z.object({
  id: z.string(),
  organization: z.string().default(""),
  role: z.string().default(""),
  startDate: z.string().default(""),
  endDate: z.string().default(""),
  bullets: z.array(z.string()).default([]),
});

export const MembershipItemSchema = z.object({
  id: z.string(),
  organization: z.string().default(""),
  role: z.string().default(""),
  startDate: z.string().default(""),
  endDate: z.string().default(""),
});

export const CustomSectionEntrySchema = z.object({
  id: z.string(),
  title: z.string().default(""),
  subtitle: z.string().default(""),
  date: z.string().default(""),
  bullets: z.array(z.string()).default([]),
});

export const CustomSectionSchema = z.object({
  id: z.string(),
  title: z.string().default("Additional Section"),
  items: z.array(CustomSectionEntrySchema).default([]),
});

export const FormattingConfigSchema = z.object({
  paperSize: z.enum(["letter", "a4"]).default("letter"),
  pageMode: z.enum(["one-page", "multi-page"]).default("one-page"),
  fontFamily: z
    .enum(["Inter", "Georgia", "Times New Roman", "Calibri", "JetBrains Mono"])
    .default("Inter"),
  fontSizePt: z.number().min(8.5).max(12).default(10),
  lineHeight: z.number().min(1.1).max(1.6).default(1.3),
  marginMm: z.number().min(8).max(25).default(14),
  accentColor: z.string().default("#1e3a8a"),
});

export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  "personalInfo",
  "summary",
  "objective",
  "education",
  "experience",
  "internships",
  "technicalSkills",
  "academicProjects",
  "personalProjects",
  "certifications",
  "achievements",
  "publications",
  "softSkills",
  "volunteering",
  "memberships",
  "languages",
  "links",
  "customSections",
];

export const ResumeDataSchema = z.object({
  schemaVersion: z.number().int().default(RESUME_SCHEMA_VERSION),
  fresherMode: z.boolean().default(false),
  personalInfo: PersonalInfoSchema.default({}),
  summary: z.string().default(""),
  objective: z.string().default(""),
  education: z.array(EducationItemSchema).default([]),
  experience: z.array(ExperienceItemSchema).default([]),
  internships: z.array(ExperienceItemSchema).default([]),
  technicalSkills: z.array(SkillCategorySchema).default([]),
  softSkills: z.array(z.string()).default([]),
  academicProjects: z.array(ProjectItemSchema).default([]),
  personalProjects: z.array(ProjectItemSchema).default([]),
  certifications: z.array(CertificationItemSchema).default([]),
  achievements: z.array(AchievementItemSchema).default([]),
  publications: z.array(PublicationItemSchema).default([]),
  languages: z.array(LanguageItemSchema).default([]),
  volunteering: z.array(VolunteeringItemSchema).default([]),
  memberships: z.array(MembershipItemSchema).default([]),
  links: z.array(LinkItemSchema).default([]),
  customSections: z.array(CustomSectionSchema).default([]),
  sectionOrder: z.array(SectionKeySchema).default(DEFAULT_SECTION_ORDER),
  hiddenSections: z.array(SectionKeySchema).default(["objective"]),
  pageBreakBefore: z.array(SectionKeySchema).default([]),
  formatting: FormattingConfigSchema.default({}),
});

export type ResumeData = z.infer<typeof ResumeDataSchema>;

export function createEmptyResume(fresherMode = false): ResumeData {
  return ResumeDataSchema.parse({
    fresherMode,
    hiddenSections: fresherMode ? ["experience", "summary"] : ["objective"],
  });
}

export function calculateResumeCompleteness(resume: ResumeData): {
  score: number;
  missing: string[];
} {
  const missing: string[] = [];
  let points = 0;

  if (resume.personalInfo.fullName.trim()) points += 10;
  else missing.push("Full name");

  if (resume.personalInfo.email.trim()) points += 10;
  else missing.push("Email address");

  if (resume.personalInfo.phone.trim()) points += 5;
  else missing.push("Phone number");

  if (resume.personalInfo.location.trim()) points += 5;
  else missing.push("Location");

  if (resume.summary.trim() || resume.objective.trim()) points += 10;
  else missing.push("Professional summary or career objective");

  if (resume.education.length > 0 && resume.education[0].institution.trim()) {
    points += 15;
  } else {
    missing.push("Education entry");
  }

  const hasWorkOrInternships =
    resume.experience.length > 0 || resume.internships.length > 0;
  const hasProjects =
    resume.academicProjects.length > 0 || resume.personalProjects.length > 0;

  if (resume.fresherMode) {
    if (hasProjects) points += 20;
    else missing.push("Academic or personal projects");

    if (hasWorkOrInternships || resume.certifications.length > 0) points += 10;
    else missing.push("Internship or certification");
  } else {
    if (hasWorkOrInternships) points += 20;
    else missing.push("Work experience");

    if (hasProjects) points += 10;
  }

  const skillCount = resume.technicalSkills.reduce(
    (acc, cat) => acc + cat.items.length,
    0
  );
  if (skillCount >= 4) points += 15;
  else missing.push("At least 4 technical skills");

  return {
    score: Math.min(100, points),
    missing,
  };
}

export const SAMPLE_EXPERIENCED_RESUME: ResumeData = ResumeDataSchema.parse({
  fresherMode: false,
  personalInfo: {
    fullName: "Aarav Sharma",
    headline: "Senior Full-Stack Software Engineer",
    email: "aarav.sharma@example.com",
    phone: "+1 (415) 555-0192",
    location: "San Francisco, CA",
    linkedin: "https://linkedin.com/in/aarav-sharma-dev",
    github: "https://github.com/aarav-sharma",
    portfolio: "https://aaravsharma.dev",
  },
  summary:
    "Full-stack software engineer with 5+ years of experience building scalable TypeScript, Next.js, and cloud-native distributed systems. Proven track record reducing API latency, improving CI/CD reliability, and mentoring engineering teams.",
  education: [
    {
      id: "edu-1",
      institution: "University of California, Berkeley",
      degree: "B.S.",
      fieldOfStudy: "Electrical Engineering and Computer Sciences",
      location: "Berkeley, CA",
      startDate: "2016-08",
      endDate: "2020-05",
      graduationYear: "2020",
      completionStatus: "completed",
      gpa: "3.82/4.0",
      coursework: ["Operating Systems", "Distributed Systems", "Databases"],
    },
  ],
  experience: [
    {
      id: "exp-1",
      company: "CloudScale Systems",
      role: "Senior Software Engineer",
      location: "San Francisco, CA",
      startDate: "2022-06",
      endDate: "Present",
      current: true,
      bullets: [
        "Architected multi-tenant Next.js and Node.js analytics dashboard serving 120,000+ monthly active users with 99.95% uptime.",
        "Reduced PostgreSQL query latency by 48% by introducing composite indexes, read replicas, and Redis caching.",
        "Led migration of 14 microservices to Docker and Kubernetes, cutting deployment rollback time from 25 minutes to 3 minutes.",
      ],
    },
    {
      id: "exp-2",
      company: "FinPulse Technologies",
      role: "Software Engineer",
      location: "Seattle, WA",
      startDate: "2020-07",
      endDate: "2022-05",
      current: false,
      bullets: [
        "Built RESTful and GraphQL payment reconciliation APIs in TypeScript and Go processing $15M+ in monthly volume.",
        "Implemented automated Playwright and Vitest regression suites, increasing pre-release defect detection by 35%.",
      ],
    },
  ],
  technicalSkills: [
    {
      id: "sk-1",
      category: "Languages",
      items: ["TypeScript", "JavaScript", "Python", "Go", "SQL"],
    },
    {
      id: "sk-2",
      category: "Frameworks & Libraries",
      items: ["Next.js", "React", "Node.js", "Tailwind CSS", "PostgreSQL"],
    },
    {
      id: "sk-3",
      category: "Cloud & DevOps",
      items: ["AWS", "Docker", "Kubernetes", "GitHub Actions", "Terraform"],
    },
  ],
  personalProjects: [
    {
      id: "proj-1",
      title: "OpenTrace Profiler",
      role: "Creator",
      techStack: ["Go", "OpenTelemetry", "React"],
      startDate: "2023-01",
      endDate: "2023-09",
      url: "https://opentrace.example.com",
      repoUrl: "https://github.com/aarav-sharma/opentrace",
      bullets: [
        "Designed an open-source distributed trace visualizer supporting OTLP ingestion and flame-graph filtering.",
      ],
    },
  ],
  certifications: [
    {
      id: "cert-1",
      name: "AWS Certified Solutions Architect – Associate",
      issuer: "Amazon Web Services",
      issueDate: "2023-04",
      expiryDate: "2026-04",
      credentialId: "AWS-ASA-98231",
      url: "",
    },
  ],
  softSkills: ["Technical Leadership", "Cross-functional Collaboration", "Mentoring"],
  hiddenSections: ["objective"],
});

export const SAMPLE_FRESHER_RESUME: ResumeData = ResumeDataSchema.parse({
  fresherMode: true,
  personalInfo: {
    fullName: "Priya Nair",
    headline: "B.Tech Computer Science Graduate | Full-Stack & Cloud Enthusiast",
    email: "priya.nair@example.com",
    phone: "+91 98765 43210",
    location: "Bengaluru, India",
    linkedin: "https://linkedin.com/in/priya-nair-cs",
    github: "https://github.com/priyanair-dev",
    portfolio: "",
  },
  objective:
    "Final-year Computer Science undergraduate seeking an entry-level Software Engineer role to apply strong foundations in data structures, TypeScript, React, and PostgreSQL.",
  education: [
    {
      id: "edu-f1",
      institution: "National Institute of Technology, Surathkal",
      degree: "B.Tech",
      fieldOfStudy: "Computer Science and Engineering",
      location: "Surathkal, India",
      startDate: "2022-08",
      endDate: "2026-05",
      graduationYear: "2026",
      completionStatus: "expected",
      gpa: "8.94 / 10.0",
      coursework: [
        "Data Structures & Algorithms",
        "Database Management Systems",
        "Computer Networks",
        "Operating Systems",
      ],
    },
  ],
  internships: [
    {
      id: "int-1",
      company: "ZetaPay Labs",
      role: "Software Engineering Intern",
      location: "Bengaluru, India",
      startDate: "2025-05",
      endDate: "2025-07",
      current: false,
      bullets: [
        "Developed internal merchant onboarding forms using React, TypeScript, and Zod validation.",
        "Optimized PostgreSQL reporting queries and added unit tests with Vitest achieving 90% branch coverage.",
      ],
    },
  ],
  academicProjects: [
    {
      id: "ap-1",
      title: "SmartCampus Attendance & Timetable System",
      role: "Team Lead (Final Year Project)",
      techStack: ["Next.js", "PostgreSQL", "Docker", "Tailwind CSS"],
      startDate: "2025-08",
      endDate: "2026-03",
      url: "",
      repoUrl: "https://github.com/priyanair-dev/smartcampus",
      bullets: [
        "Built role-based academic scheduling portal supporting 400+ simulated student records and conflict detection.",
        "Containerized backend services with Docker Compose and automated schema migrations.",
      ],
    },
  ],
  technicalSkills: [
    {
      id: "fsk-1",
      category: "Programming Languages",
      items: ["C++", "Python", "TypeScript", "JavaScript", "SQL"],
    },
    {
      id: "fsk-2",
      category: "Web & Databases",
      items: ["React", "Next.js", "Node.js", "PostgreSQL", "Tailwind CSS"],
    },
    {
      id: "fsk-3",
      category: "Tools",
      items: ["Git", "Docker", "Linux", "Postman"],
    },
  ],
  achievements: [
    {
      id: "ach-1",
      title: "Smart India Hackathon Finalist",
      issuer: "Ministry of Education, India",
      date: "2024-12",
      description: "Selected among top 5 teams in the Student Innovation track for building an offline-first disaster relief tracker.",
    },
  ],
  hiddenSections: ["summary", "experience"],
});
