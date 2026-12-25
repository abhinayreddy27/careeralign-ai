import { ResumeData } from "@/lib/schema/resume";
import { analyzeResumeAts } from "@/lib/ats/engine";
import { evaluateSkillsWithEvidence } from "@/lib/ats/skill-matcher";

export interface CgpaFormula {
  id: string;
  university: string;
  formulaLabel: string;
  convert: (cgpa: number) => number;
}

export const VERIFIED_CGPA_FORMULAS: CgpaFormula[] = [
  {
    id: "cbse",
    university: "CBSE (10-point scale)",
    formulaLabel: "CGPA × 9.5",
    convert: (c) => Number((c * 9.5).toFixed(2)),
  },
  {
    id: "vtu",
    university: "VTU (Visvesvaraya Technological University, 2018/2021 scheme)",
    formulaLabel: "(CGPA - 0.75) × 10",
    convert: (c) => Number(Math.max(0, (c - 0.75) * 10).toFixed(2)),
  },
  {
    id: "anna",
    university: "Anna University (10-point scale)",
    formulaLabel: "CGPA × 10",
    convert: (c) => Number((c * 10).toFixed(2)),
  },
  {
    id: "mumbai",
    university: "University of Mumbai (10-point scale)",
    formulaLabel: "7.1 × CGPA + 11",
    convert: (c) => Number((7.1 * c + 11).toFixed(2)),
  },
];

export function buildLearningRoadmap(missingSkills: string[]) {
  return missingSkills.slice(0, 6).map((skill, idx) => ({
    week: `Week ${idx + 1}`,
    skill,
    action: `Review official ${skill} documentation, build 1 small verifiable project module, and add unit tests.`,
  }));
}

export function compareResumeAcrossJobs(
  resume: ResumeData,
  jobs: Array<{ label: string; jdText: string }>
) {
  return jobs
    .filter((j) => j.jdText.trim().length > 15)
    .map((j) => {
      const report = analyzeResumeAts(resume, j.jdText);
      return {
        label: j.label || report.parsedJd?.jobTitle || "Target Role",
        overallScore: report.overallScore,
        jdMatchingScore: report.jdMatchingScore ?? 0,
        jobEligibilityScore: report.jobEligibilityScore ?? 0,
        matchedCount: report.matchedKeywords.length,
        missingMandatory: report.requiredSkillsMissing,
        missingPreferred: report.preferredSkillsMissing,
      };
    });
}

export function generateApplicationEmail(
  resume: ResumeData,
  company: string,
  role: string
): string {
  const p = resume.personalInfo;
  return `Subject: Application for ${role} — ${p.fullName || "Candidate"}

Dear Hiring Team at ${company || "[Company]"},

I am writing to apply for the ${role || "[Role]"} position. With my background in ${
    resume.technicalSkills[0]?.items.slice(0, 4).join(", ") || "software engineering"
  }, I am excited about the opportunity to contribute to your team.

Please find my resume attached for your review. I would welcome the chance to discuss how my experience aligns with your needs.

Best regards,
${p.fullName || "[Your Name]"}
${p.email || ""} ${p.phone ? `| ${p.phone}` : ""}`.trim();
}

export function generateFollowUpEmail(
  resume: ResumeData,
  company: string,
  role: string,
  interviewer = "Hiring Team"
): string {
  const p = resume.personalInfo;
  return `Subject: Thank you — ${role} Interview at ${company}

Dear ${interviewer},

Thank you for taking the time to speak with me regarding the ${role || "[Role]"} role at ${company || "[Company]"}. I enjoyed learning more about the team's engineering priorities and sharing my background.

Please let me know if I can provide any additional details as you finalize next steps.

Best regards,
${p.fullName || "[Your Name]"}`.trim();
}

export function generateProfessionalBio(resume: ResumeData, thirdPerson = false): string {
  const p = resume.personalInfo;
  const name = p.fullName || "The candidate";
  const topSkills = resume.technicalSkills
    .flatMap((c) => c.items)
    .slice(0, 5)
    .join(", ");
  if (thirdPerson) {
    return `${name} is a ${p.headline || "technology professional"} based in ${
      p.location || "India/US"
    }, specializing in ${topSkills || "modern software development"}. ${
      resume.summary || resume.objective || ""
    }`.trim();
  }
  return `I am ${p.fullName || "a software engineer"}, a ${
    p.headline || "technology professional"
  } focused on ${topSkills || "building reliable software"}. ${
    resume.summary || resume.objective || ""
  }`.trim();
}

export function generateRecruiterOutreach(
  resume: ResumeData,
  company: string,
  role: string
): string {
  const p = resume.personalInfo;
  const topSkills = resume.technicalSkills
    .flatMap((c) => c.items)
    .slice(0, 4)
    .join(", ");
  return `Hi [Recruiter Name],

I recently noticed the ${role || "[Role]"} opening at ${company || "[Company]"}. My background includes hands-on work with ${
    topSkills || "modern software systems"
  }, and I have tailored my resume specifically to highlight aligned projects and experience.

I would appreciate a quick conversation if you are actively reviewing candidates.

Thanks,
${p.fullName || "[Your Name]"}
${p.linkedin || p.github || p.email || ""}`.trim();
}

export function generateTruthfulCoverLetterDraft(
  resume: ResumeData,
  company: string,
  role: string,
  matchedKeywords: string[]
): string {
  const p = resume.personalInfo;
  const recentExp = resume.experience[0] || resume.internships[0];
  const expSentence = recentExp
    ? `Most recently, as ${recentExp.role} at ${recentExp.company}, I worked directly on deliverables relevant to this position.`
    : `Through my academic and hands-on engineering projects, I have built verifiable foundations for this role.`;
  return `Dear Hiring Manager,

I am applying for the ${role || "[Role]"} position at ${company || "[Company]"}. Based on the requirements shared, my background aligns closely in areas including ${
    matchedKeywords.slice(0, 6).join(", ") || "software development and problem solving"
  }.

${expSentence} Every qualification listed in my attached resume reflects verified experience and projects.

Thank you for your time and consideration.

Sincerely,
${p.fullName || "[Your Name]"}
${[p.email, p.phone, p.location].filter(Boolean).join(" | ")}`.trim();
}

export function generateTruthfulSummaryForTarget(
  resume: ResumeData,
  targetRole: string,
  matchedSkills: string[]
): string {
  const cleanRole =
    targetRole && targetRole.length <= 60 && !/[.;]/.test(targetRole)
      ? targetRole.trim()
      : "";
  const candidateSkills = Array.from(
    new Set(resume.technicalSkills.flatMap((cat) => cat.items).map((s) => s.trim()).filter(Boolean))
  );
  const verifiedMatched =
    matchedSkills.length > 0
      ? evaluateSkillsWithEvidence(resume, matchedSkills).matchedRequired.map((m) => m.skill)
      : [];
  const highlightedSkills = Array.from(
    new Set(verifiedMatched.length > 0 ? verifiedMatched : candidateSkills)
  ).slice(0, 5);

  const primaryExp = resume.experience[0] || resume.internships[0];
  const primaryProject = resume.personalProjects[0] || resume.academicProjects[0];

  const identity = resume.personalInfo.headline.trim()
    || (resume.fresherMode ? "Engineering graduate" : "Software engineer");
  const roleLead = cleanRole
    ? `${identity} targeting ${cleanRole} roles`
    : identity;

  const experienceClause = primaryExp
    ? ` with verified experience as ${primaryExp.role} at ${primaryExp.company}`
    : primaryProject
      ? ` with hands-on project experience building ${primaryProject.title}`
      : "";

  const skillsSentence =
    highlightedSkills.length > 0
      ? ` Core verified stack includes ${highlightedSkills.join(", ")}.`
      : "";

  return `${roleLead}${experienceClause}.${skillsSentence}`.trim();
}
