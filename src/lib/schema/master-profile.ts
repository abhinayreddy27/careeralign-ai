import { z } from "zod";
import {
  AchievementItemSchema,
  CertificationItemSchema,
  EducationItemSchema,
  ExperienceItemSchema,
  PersonalInfoSchema,
  ProjectItemSchema,
  ResumeData,
  SkillCategorySchema,
} from "./resume";

export const MasterProfileSchema = z.object({
  id: z.string().default("master-profile-1"),
  version: z.number().int().default(1),
  updatedAt: z.string().default(() => new Date().toISOString()),
  personalInfo: PersonalInfoSchema.default({}),
  education: z.array(EducationItemSchema).default([]),
  experience: z.array(ExperienceItemSchema).default([]),
  internships: z.array(ExperienceItemSchema).default([]),
  technicalSkills: z.array(SkillCategorySchema).default([]),
  softSkills: z.array(z.string()).default([]),
  academicProjects: z.array(ProjectItemSchema).default([]),
  personalProjects: z.array(ProjectItemSchema).default([]),
  certifications: z.array(CertificationItemSchema).default([]),
  achievements: z.array(AchievementItemSchema).default([]),
});

export type MasterProfile = z.infer<typeof MasterProfileSchema>;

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
    education: structuredClone(profile.education),
    experience: structuredClone(profile.experience),
    internships: structuredClone(profile.internships),
    technicalSkills: structuredClone(profile.technicalSkills),
    softSkills: [...profile.softSkills],
    academicProjects: structuredClone(profile.academicProjects),
    personalProjects: structuredClone(profile.personalProjects),
    certifications: structuredClone(profile.certifications),
    achievements: structuredClone(profile.achievements),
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

  return changes;
}
