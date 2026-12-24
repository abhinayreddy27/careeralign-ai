import { createEmptyResume, ResumeData, ResumeDataSchema } from "@/lib/schema/resume";

export interface ImportParseResult {
  resume: ResumeData;
  extractedText: string;
  uncertainFields: string[];
  warnings: string[];
  detectedSections: string[];
}

export function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function stripLatexCommands(tex: string): string {
  return tex
    .replace(/%.*$/gm, "")
    .replace(/\\documentclass[\s\S]*?\\begin\{document\}/g, "")
    .replace(/\\end\{document\}/g, "")
    .replace(/\\(textbf|textit|emph|underline|href\{[^}]*\})\{([^}]*)\}/g, "$2")
    .replace(/\\section\*?\{([^}]*)\}/g, "\n\n$1\n")
    .replace(/\\resumeItem\{([^}]*)\}/g, "\n- $1")
    .replace(/\\[a-zA-Z]+\*?(\[[^\]]*\])?/g, " ")
    .replace(/[{}]/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function parsePlainTextToResume(rawText: string): ImportParseResult {
  const text = rawText.replace(/\r\n/g, "\n").trim();
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const resume = createEmptyResume(false);
  const uncertainFields: string[] = [];
  const warnings: string[] = [];
  const detectedSections: string[] = [];

  if (lines.length === 0) {
    warnings.push("Uploaded document appears empty or scanned (no selectable text found).");
    return { resume, extractedText: text, uncertainFields: ["All fields"], warnings, detectedSections };
  }

  // Contact extraction
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(\+?\d[\d\s\-()]{7,18}\d)/);
  const linkedinMatch = text.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[^\s|]+/i);
  const githubMatch = text.match(/https?:\/\/(?:www\.)?github\.com\/[^\s|]+/i);

  resume.personalInfo.fullName = lines[0].slice(0, 80);
  if (lines[0].includes("@") || lines[0].length > 50) {
    uncertainFields.push("personalInfo.fullName");
  }

  if (emailMatch) resume.personalInfo.email = emailMatch[0];
  else uncertainFields.push("personalInfo.email");

  if (phoneMatch) resume.personalInfo.phone = phoneMatch[0].trim();
  if (linkedinMatch) resume.personalInfo.linkedin = linkedinMatch[0];
  if (githubMatch) resume.personalInfo.github = githubMatch[0];

  // Section splitting
  const sectionRegex =
    /^(summary|professional summary|profile|objective|career objective|education|experience|work experience|internships|skills|technical skills|projects|academic projects|certifications|achievements|publications|languages)\b/i;

  let currentSection = "header";
  const buckets: Record<string, string[]> = {};

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].replace(/^#+\s*/, "").replace(/:$/, "");
    const match = line.match(sectionRegex);
    if (match && line.length < 45) {
      currentSection = match[1].toLowerCase();
      if (!detectedSections.includes(currentSection)) {
        detectedSections.push(currentSection);
      }
      if (!buckets[currentSection]) buckets[currentSection] = [];
    } else {
      if (!buckets[currentSection]) buckets[currentSection] = [];
      buckets[currentSection].push(lines[i]);
    }
  }

  const summaryLines =
    buckets["summary"] || buckets["professional summary"] || buckets["profile"];
  if (summaryLines?.length) {
    resume.summary = summaryLines.join(" ");
  }

  const objLines = buckets["objective"] || buckets["career objective"];
  if (objLines?.length) {
    resume.objective = objLines.join(" ");
  }

  const skillLines = buckets["technical skills"] || buckets["skills"];
  if (skillLines?.length) {
    const allSkills = skillLines
      .join(", ")
      .split(/[,•|]/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length < 40);
    if (allSkills.length > 0) {
      resume.technicalSkills = [
        {
          id: "imp-sk-1",
          category: "Imported Skills",
          items: Array.from(new Set(allSkills)),
        },
      ];
    }
  } else {
    uncertainFields.push("technicalSkills");
  }

  const eduLines = buckets["education"];
  if (eduLines?.length) {
    resume.education = [
      {
        id: "imp-edu-1",
        institution: eduLines[0] || "",
        degree: eduLines[1] || "",
        fieldOfStudy: "",
        location: "",
        startDate: "",
        endDate: "",
        graduationYear: "",
        completionStatus: "completed",
        gpa: "",
        coursework: [],
      },
    ];
    uncertainFields.push("education (verify institution, degree & dates)");
  }

  const expLines = buckets["work experience"] || buckets["experience"];
  if (expLines?.length) {
    const bullets = expLines
      .filter((l) => l.startsWith("-") || l.startsWith("*") || l.startsWith("•"))
      .map((l) => l.replace(/^[-*•]\s*/, ""));
    resume.experience = [
      {
        id: "imp-exp-1",
        company: expLines[0] || "Verify Company",
        role: expLines[1] || "Verify Role",
        location: "",
        startDate: "",
        endDate: "",
        current: false,
        bullets: bullets.length > 0 ? bullets : expLines.slice(1),
      },
    ];
    uncertainFields.push("experience (verify company, role & dates)");
  }

  const projLines = buckets["projects"] || buckets["academic projects"];
  if (projLines?.length) {
    resume.personalProjects = [
      {
        id: "imp-proj-1",
        title: projLines[0] || "Imported Project",
        role: "",
        techStack: [],
        startDate: "",
        endDate: "",
        url: "",
        repoUrl: "",
        bullets: projLines.slice(1).map((l) => l.replace(/^[-*•]\s*/, "")),
      },
    ];
  }

  return {
    resume: ResumeDataSchema.parse(resume),
    extractedText: text,
    uncertainFields,
    warnings,
    detectedSections,
  };
}
