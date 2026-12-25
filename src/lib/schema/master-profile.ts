import { z } from "zod";
import {
  AchievementItemSchema,
  CertificationItemSchema,
  CustomSectionSchema,
  EducationItemSchema,
  ExperienceItemSchema,
  LanguageItemSchema,
  LinkItemSchema,
  MembershipItemSchema,
  PersonalInfoSchema,
  ProjectItemSchema,
  PublicationItemSchema,
  ResumeData,
  SkillCategorySchema,
  VolunteeringItemSchema,
} from "./resume";

export const FactSourceRecordSchema = z.object({
  section: z.string(),
  source: z.enum(["manual", "import", "resume_sync"]),
  verificationStatus: z
    .enum(["confirmed", "imported", "ai_extracted", "missing"])
    .default("confirmed"),
  approvedAt: z.string(),
  note: z.string().optional(),
});

export const CareerPreferencesSchema = z.object({
  targetRoles: z.array(z.string()).default([]),
  targetIndustries: z.array(z.string()).default([]),
  preferredLocations: z.array(z.string()).default([]),
  workArrangement: z
    .enum(["any", "remote", "hybrid", "onsite"])
    .default("any"),
  workAuthorization: z.string().default(""),
  gradingSystem: z
    .enum(["10-point-cgpa", "4-point-gpa", "percentage", "other"])
    .default("10-point-cgpa"),
  activeBacklogs: z
    .enum(["none", "has_backlogs", "not_applicable"])
    .default("not_applicable"),
});

export const MasterProfileSchema = z.object({
  id: z.string().default("master-profile-1"),
  version: z.number().int().default(1),
  updatedAt: z.string().default(() => new Date().toISOString()),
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
  careerPreferences: CareerPreferencesSchema.default({}),
  factSources: z.array(FactSourceRecordSchema).default([]),
});

export type MasterProfile = z.infer<typeof MasterProfileSchema>;
export type CareerPreferences = z.infer<typeof CareerPreferencesSchema>;

export interface ProfileFactChange {
  field: string;
  currentValue: string;
  proposedValue: string;
}

export function applyMasterProfileToResume(
  profile: MasterProfile,
  target: ResumeData
): ResumeData {
  return {
    ...target,
    personalInfo: structuredClone(profile.personalInfo),
    summary: profile.summary || target.summary,
    objective: profile.objective || target.objective,
    education: structuredClone(profile.education),
    experience: structuredClone(profile.experience),
    internships: structuredClone(profile.internships),
    technicalSkills: structuredClone(profile.technicalSkills),
    softSkills: [...profile.softSkills],
    academicProjects: structuredClone(profile.academicProjects),
    personalProjects: structuredClone(profile.personalProjects),
    certifications: structuredClone(profile.certifications),
    achievements: structuredClone(profile.achievements),
    publications: structuredClone(profile.publications),
    languages: structuredClone(profile.languages),
    volunteering: structuredClone(profile.volunteering),
    memberships: structuredClone(profile.memberships),
    links: structuredClone(profile.links),
    customSections: structuredClone(profile.customSections),
  };
}

export function detectMasterProfileChanges(
  current: MasterProfile,
  candidate: ResumeData
): ProfileFactChange[] {
  const changes: ProfileFactChange[] = [];

  if (current.personalInfo.fullName !== candidate.personalInfo.fullName) {
    changes.push({
      field: "Full Name",
      currentValue: current.personalInfo.fullName || "(empty)",
      proposedValue: candidate.personalInfo.fullName || "(empty)",
    });
  }
  if (current.personalInfo.email !== candidate.personalInfo.email) {
    changes.push({
      field: "Email",
      currentValue: current.personalInfo.email || "(empty)",
      proposedValue: candidate.personalInfo.email || "(empty)",
    });
  }
  if (current.education.length !== candidate.education.length) {
    changes.push({
      field: "Education Entries",
      currentValue: `${current.education.length} verified entries`,
      proposedValue: `${candidate.education.length} entries`,
    });
  }
  if (current.experience.length !== candidate.experience.length) {
    changes.push({
      field: "Work Experience Entries",
      currentValue: `${current.experience.length} verified entries`,
      proposedValue: `${candidate.experience.length} entries`,
    });
  }
  if (current.certifications.length !== candidate.certifications.length) {
    changes.push({
      field: "Certifications",
      currentValue: `${current.certifications.length} verified entries`,
      proposedValue: `${candidate.certifications.length} entries`,
    });
  }
  if (current.publications.length !== candidate.publications.length) {
    changes.push({
      field: "Publications",
      currentValue: `${current.publications.length} verified entries`,
      proposedValue: `${candidate.publications.length} entries`,
    });
  }
  if (current.languages.length !== candidate.languages.length) {
    changes.push({
      field: "Languages",
      currentValue: `${current.languages.length} verified entries`,
      proposedValue: `${candidate.languages.length} entries`,
    });
  }

  return changes;
}
