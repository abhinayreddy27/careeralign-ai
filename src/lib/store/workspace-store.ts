"use client";

import {
  ResumeData,
  ResumeDataSchema,
  SAMPLE_EXPERIENCED_RESUME,
  SAMPLE_FRESHER_RESUME,
  calculateResumeCompleteness,
} from "@/lib/schema/resume";
import {
  MasterProfile,
  MasterProfileSchema,
} from "@/lib/schema/master-profile";

export interface StoredResume {
  id: string;
  title: string;
  templateId: string;
  editorMode: "visual" | "word" | "latex";
  data: ResumeData;
  richTextHtml?: string;
  completenessScore: number;
  masterProfileId?: string;
  revision?: number;
  lastSaveToken?: string;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LatexCompileHistoryItem {
  id: string;
  entryFile: string;
  status: "success" | "error";
  log: string;
  createdAt: string;
}

export interface StoredLatexProject {
  id: string;
  name: string;
  entryFile: string;
  files: Array<{ path: string; content: string }>;
  lastCompileStatus?: "success" | "error" | "pending";
  lastCompileLog?: string;
  updatedAt: string;
}

export interface CrashDraft {
  resumeId: string;
  title: string;
  templateId: string;
  data: ResumeData;
  savedAt: string;
}

export interface StoredResumeVersion {
  id: string;
  resumeId: string;
  versionNumber: number;
  label: string;
  templateId: string;
  data: ResumeData;
  createdAt: string;
}

export interface StoredJobApplication {
  id: string;
  company: string;
  jobTitle: string;
  jobDescription: string;
  applicationUrl: string;
  applicationDate: string;
  resumeId: string;
  resumeTitle: string;
  coverLetterId?: string;
  interviewDate?: string;
  followUpDate?: string;
  atsScore?: number;
  channel?: string;
  readinessState?: string;
  notes: string;
  status:
    | "interested"
    | "preparing"
    | "applied"
    | "screening"
    | "interview_scheduled"
    | "offer_received"
    | "rejected"
    | "withdrawn";
  updatedAt: string;
}

export interface StoredRejectionRecord {
  id: string;
  employer: string;
  jobTitle: string;
  applicationDate: string;
  rejectionDate: string;
  stage:
    | "no_response"
    | "rejected_before_interview"
    | "assessment_invitation"
    | "assessment_unsuccessful"
    | "interview_invitation"
    | "interview_unsuccessful"
    | "offer"
    | "withdrawn";
  explicitReason: string;
  isGenericTemplate: boolean;
  missingSkills: string[];
  channel: string;
  resumeTitle: string;
  notes: string;
  createdAt: string;
}

export interface StoredCoverLetter {
  id: string;
  companyName: string;
  jobTitle: string;
  hiringManager: string;
  tone: string;
  content: string;
  resumeId?: string;
  createdAt: string;
}

export interface StoredInterviewSession {
  id: string;
  title: string;
  questions: Array<{
    category: string;
    question: string;
    framework: string;
    starTip: string;
  }>;
  notes: string;
  createdAt: string;
}

export interface StoredAtsHistory {
  id: string;
  resumeTitle: string;
  jobTitle: string;
  overallScore: number;
  generalQualityScore: number;
  createdAt: string;
}

export interface UserPreferences {
  defaultPaperSize: "letter" | "a4";
  aiDataConsent: boolean;
  autoSaveEnabled: boolean;
  fresherModeDefault: boolean;
  clearLocalOnLogout: boolean;
}

const BASE_KEYS = {
  resumes: "resumes_v1",
  activeResumeId: "active_resume_id_v1",
  versions: "versions_v1",
  applications: "applications_v1",
  coverLetters: "cover_letters_v1",
  interviews: "interviews_v1",
  atsHistory: "ats_history_v1",
  preferences: "preferences_v1",
  masterProfile: "master_profile_v1",
  crashDrafts: "crash_drafts_v1",
  latexHistory: "latex_history_v1",
  latexProjects: "latex_projects_v1",
  rejections: "rejection_records_v1",
  profile: "account_profile_v1",
  feedback: "feedback_reports_v1",
} as const;

let activeUserScope = "guest";

export function setWorkspaceUserScope(userId: string | null): void {
  activeUserScope = userId && userId.trim() ? userId.trim() : "guest";
}

export function getWorkspaceUserScope(): string {
  return activeUserScope;
}

function scopedKey(base: keyof typeof BASE_KEYS, scopeOverride?: string): string {
  const scope = scopeOverride || activeUserScope;
  return `careeralign_u_${scope}_${BASE_KEYS[base]}`;
}

export function getScopedStorageKey(base: keyof typeof BASE_KEYS): string {
  return scopedKey(base);
}

export function getGuestDraftCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(scopedKey("resumes", "guest"));
    if (!raw) return 0;
    const list = JSON.parse(raw) as StoredResume[];
    return list.filter((r) => !r.deletedAt).length;
  } catch {
    return 0;
  }
}

export function hydrateWorkspaceFromCloud(cloud: {
  resumes: StoredResume[];
  versions: StoredResumeVersion[];
  applications: StoredJobApplication[];
  coverLetters: StoredCoverLetter[];
  interviews: StoredInterviewSession[];
  atsHistory: StoredAtsHistory[];
  masterProfile: MasterProfile | null;
  latexProjects?: StoredLatexProject[];
}): void {
  if (typeof window === "undefined") return;
  if (cloud.resumes.length > 0) {
    writeStorage(KEYS.resumes, cloud.resumes);
    const currentActiveId = readStorage<string>(KEYS.activeResumeId, "");
    const stillActive = cloud.resumes.find((r) => r.id === currentActiveId && !r.deletedAt);
    const firstActive = stillActive ?? cloud.resumes.find((r) => !r.deletedAt) ?? cloud.resumes[0];
    writeStorage(KEYS.activeResumeId, firstActive.id);
  } else {
    window.localStorage.removeItem(KEYS.resumes);
    window.localStorage.removeItem(KEYS.activeResumeId);
  }
  writeStorage(KEYS.versions, cloud.versions);
  writeStorage(KEYS.applications, cloud.applications);
  writeStorage(KEYS.coverLetters, cloud.coverLetters);
  writeStorage(KEYS.interviews, cloud.interviews);
  writeStorage(KEYS.atsHistory, cloud.atsHistory);
  if (cloud.latexProjects) writeStorage(KEYS.latexProjects, cloud.latexProjects);
  if (cloud.masterProfile) writeStorage(KEYS.masterProfile, cloud.masterProfile);
}

const KEYS = new Proxy({} as Record<keyof typeof BASE_KEYS, string>, {
  get(_target, prop: string) {
    return scopedKey(prop as keyof typeof BASE_KEYS);
  },
});

export function clearAccountLocalData(scope: string): void {
  if (typeof window === "undefined") return;
  (Object.keys(BASE_KEYS) as Array<keyof typeof BASE_KEYS>).forEach((k) => {
    window.localStorage.removeItem(scopedKey(k, scope));
  });
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(id: string | null | undefined): boolean {
  return Boolean(id && UUID_RE.test(id));
}

export function migrateGuestDraftsToUser(userId: string): number {
  if (typeof window === "undefined" || !userId) return 0;
  const guestRaw = window.localStorage.getItem(scopedKey("resumes", "guest"));
  if (!guestRaw) return 0;
  try {
    const guestResumes = JSON.parse(guestRaw) as StoredResume[];
    const userRaw = window.localStorage.getItem(scopedKey("resumes", userId));
    const userResumes = userRaw ? (JSON.parse(userRaw) as StoredResume[]) : [];
    const existingIds = new Set(userResumes.map((r) => r.id));
    const toImport = guestResumes
      .filter((r) => !r.deletedAt)
      .map((r) => ({
        ...r,
        id: isUuid(r.id) && !existingIds.has(r.id) ? r.id : crypto.randomUUID(),
      }));
    if (toImport.length === 0) return 0;
    window.localStorage.setItem(
      scopedKey("resumes", userId),
      JSON.stringify([...toImport, ...userResumes])
    );
    return toImport.length;
  } catch {
    return 0;
  }
}

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function ensureInitialResumes(): StoredResume[] {
  const existing = readStorage<StoredResume[]>(KEYS.resumes, []);
  if (existing.length > 0) return existing;

  const now = new Date().toISOString();
  const initial: StoredResume[] = [
    {
      id: crypto.randomUUID(),
      title: "Senior Full-Stack Engineer Resume",
      templateId: "jakes-resume",
      editorMode: "visual",
      data: SAMPLE_EXPERIENCED_RESUME,
      completenessScore: calculateResumeCompleteness(SAMPLE_EXPERIENCED_RESUME).score,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: "Indian Engineering Fresher Resume",
      templateId: "indian-fresher",
      editorMode: "visual",
      data: SAMPLE_FRESHER_RESUME,
      completenessScore: calculateResumeCompleteness(SAMPLE_FRESHER_RESUME).score,
      createdAt: now,
      updatedAt: now,
    },
  ];
  writeStorage(KEYS.resumes, initial);
  writeStorage(KEYS.activeResumeId, initial[0].id);
  return initial;
}

export function listResumes(includeTrashed = false): StoredResume[] {
  const all = ensureInitialResumes();
  return includeTrashed ? all : all.filter((r) => !r.deletedAt);
}

export function listTrashedResumes(): StoredResume[] {
  return ensureInitialResumes().filter((r) => Boolean(r.deletedAt));
}

export function getActiveResume(): StoredResume {
  const resumes = listResumes(false);
  const pool = resumes.length > 0 ? resumes : ensureInitialResumes();
  const activeId = readStorage<string>(KEYS.activeResumeId, pool[0].id);
  return pool.find((r) => r.id === activeId) ?? pool[0];
}

export function setActiveResumeId(id: string): void {
  writeStorage(KEYS.activeResumeId, id);
}

export function saveResume(resume: StoredResume): StoredResume {
  const resumes = ensureInitialResumes();
  const validatedData = ResumeDataSchema.parse(resume.data);
  const idx = resumes.findIndex((r) => r.id === resume.id);
  const existing = idx >= 0 ? resumes[idx] : null;
  if (existing && resume.lastSaveToken && existing.lastSaveToken === resume.lastSaveToken) {
    return existing; // Idempotent save
  }
  const updated: StoredResume = {
    ...resume,
    data: validatedData,
    completenessScore: calculateResumeCompleteness(validatedData).score,
    revision: (existing?.revision ?? resume.revision ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    resumes[idx] = updated;
  } else {
    resumes.unshift(updated);
  }
  writeStorage(KEYS.resumes, resumes);
  return updated;
}

export function saveResumeWithConflictCheck(
  resume: StoredResume,
  expectedRevision?: number
): { ok: true; resume: StoredResume } | { ok: false; conflictRevision: number; serverResume: StoredResume } {
  const resumes = ensureInitialResumes();
  const existing = resumes.find((r) => r.id === resume.id);
  if (
    existing &&
    expectedRevision !== undefined &&
    (existing.revision ?? 0) > expectedRevision
  ) {
    return {
      ok: false,
      conflictRevision: existing.revision ?? 0,
      serverResume: existing,
    };
  }
  return { ok: true, resume: saveResume(resume) };
}

export function deleteResume(id: string): void {
  // Soft delete by default for reliability & recovery
  const resumes = ensureInitialResumes().map((r) =>
    r.id === id ? { ...r, deletedAt: new Date().toISOString() } : r
  );
  writeStorage(KEYS.resumes, resumes);
}

export function restoreResume(id: string): void {
  const resumes = ensureInitialResumes().map((r) =>
    r.id === id ? { ...r, deletedAt: null } : r
  );
  writeStorage(KEYS.resumes, resumes);
}

export function permanentlyDeleteResume(id: string): void {
  const resumes = ensureInitialResumes().filter((r) => r.id !== id);
  writeStorage(KEYS.resumes, resumes);
  const versions = listVersions().filter((v) => v.resumeId !== id);
  writeStorage(KEYS.versions, versions);
}

export function duplicateResume(id: string): StoredResume | null {
  const resumes = ensureInitialResumes();
  const target = resumes.find((r) => r.id === id);
  if (!target) return null;
  const now = new Date().toISOString();
  const copy: StoredResume = {
    ...target,
    id: crypto.randomUUID(),
    title: `${target.title} (Copy)`,
    createdAt: now,
    updatedAt: now,
  };
  resumes.unshift(copy);
  writeStorage(KEYS.resumes, resumes);
  return copy;
}

export function listVersions(resumeId?: string): StoredResumeVersion[] {
  const all = readStorage<StoredResumeVersion[]>(KEYS.versions, []);
  return resumeId ? all.filter((v) => v.resumeId === resumeId) : all;
}

export function createResumeVersion(
  resume: StoredResume,
  label = ""
): StoredResumeVersion {
  const all = readStorage<StoredResumeVersion[]>(KEYS.versions, []);
  const forResume = all.filter((v) => v.resumeId === resume.id);
  const nextVersion =
    forResume.length > 0
      ? Math.max(...forResume.map((v) => v.versionNumber)) + 1
      : 1;
  const version: StoredResumeVersion = {
    id: crypto.randomUUID(),
    resumeId: resume.id,
    versionNumber: nextVersion,
    label: label || `Snapshot v${nextVersion}`,
    templateId: resume.templateId,
    data: structuredClone(resume.data),
    createdAt: new Date().toISOString(),
  };
  all.unshift(version);
  writeStorage(KEYS.versions, all);
  return version;
}

export function listApplications(): StoredJobApplication[] {
  return readStorage<StoredJobApplication[]>(KEYS.applications, []);
}

export function saveApplications(apps: StoredJobApplication[]): void {
  writeStorage(KEYS.applications, apps);
}

export function listCoverLetters(): StoredCoverLetter[] {
  return readStorage<StoredCoverLetter[]>(KEYS.coverLetters, []);
}

export function saveCoverLetters(letters: StoredCoverLetter[]): void {
  writeStorage(KEYS.coverLetters, letters);
}

export function listInterviewSessions(): StoredInterviewSession[] {
  return readStorage<StoredInterviewSession[]>(KEYS.interviews, []);
}

export function saveInterviewSessions(sessions: StoredInterviewSession[]): void {
  writeStorage(KEYS.interviews, sessions);
}

export function listAtsHistory(): StoredAtsHistory[] {
  return readStorage<StoredAtsHistory[]>(KEYS.atsHistory, []);
}

export function appendAtsHistory(entry: StoredAtsHistory): void {
  const all = listAtsHistory();
  all.unshift(entry);
  writeStorage(KEYS.atsHistory, all.slice(0, 50));
}

export function getPreferences(): UserPreferences {
  return readStorage<UserPreferences>(KEYS.preferences, {
    defaultPaperSize: "letter",
    aiDataConsent: false,
    autoSaveEnabled: true,
    fresherModeDefault: false,
    clearLocalOnLogout: true,
  });
}

export function savePreferences(prefs: UserPreferences): void {
  writeStorage(KEYS.preferences, prefs);
}

export function clearAllWorkspaceData(): void {
  if (typeof window === "undefined") return;
  clearAccountLocalData(activeUserScope);
}

export function getMasterProfile(): MasterProfile {
  const existing = readStorage<MasterProfile | null>(KEYS.masterProfile, null);
  if (existing) {
    return MasterProfileSchema.parse(existing);
  }
  const initial = MasterProfileSchema.parse({
    personalInfo: SAMPLE_EXPERIENCED_RESUME.personalInfo,
    education: SAMPLE_EXPERIENCED_RESUME.education,
    experience: SAMPLE_EXPERIENCED_RESUME.experience,
    internships: SAMPLE_EXPERIENCED_RESUME.internships,
    technicalSkills: SAMPLE_EXPERIENCED_RESUME.technicalSkills,
    softSkills: SAMPLE_EXPERIENCED_RESUME.softSkills,
    academicProjects: SAMPLE_EXPERIENCED_RESUME.academicProjects,
    personalProjects: SAMPLE_EXPERIENCED_RESUME.personalProjects,
    certifications: SAMPLE_EXPERIENCED_RESUME.certifications,
    achievements: SAMPLE_EXPERIENCED_RESUME.achievements,
  });
  writeStorage(KEYS.masterProfile, initial);
  return initial;
}

export function saveMasterProfile(profile: MasterProfile): MasterProfile {
  const validated = MasterProfileSchema.parse({
    ...profile,
    version: (profile.version || 0) + 1,
    updatedAt: new Date().toISOString(),
  });
  writeStorage(KEYS.masterProfile, validated);
  return validated;
}

export function saveCrashDraft(draft: CrashDraft): void {
  const all = readStorage<Record<string, CrashDraft>>(KEYS.crashDrafts, {});
  all[draft.resumeId] = draft;
  writeStorage(KEYS.crashDrafts, all);
}

export function getCrashDraft(resumeId: string): CrashDraft | null {
  const all = readStorage<Record<string, CrashDraft>>(KEYS.crashDrafts, {});
  return all[resumeId] ?? null;
}

export function clearCrashDraft(resumeId: string): void {
  const all = readStorage<Record<string, CrashDraft>>(KEYS.crashDrafts, {});
  delete all[resumeId];
  writeStorage(KEYS.crashDrafts, all);
}

export function listLatexHistory(): LatexCompileHistoryItem[] {
  return readStorage<LatexCompileHistoryItem[]>(KEYS.latexHistory, []);
}

export function appendLatexHistory(item: LatexCompileHistoryItem): void {
  const all = listLatexHistory();
  all.unshift(item);
  writeStorage(KEYS.latexHistory, all.slice(0, 25));
}

export function listLatexProjects(): StoredLatexProject[] {
  return readStorage<StoredLatexProject[]>(KEYS.latexProjects, []);
}

export function saveLatexProject(project: StoredLatexProject): StoredLatexProject {
  const all = listLatexProjects();
  const updated: StoredLatexProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  };
  const idx = all.findIndex((p) => p.id === project.id);
  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.unshift(updated);
  }
  writeStorage(KEYS.latexProjects, all);
  return updated;
}

export function deleteLatexProject(id: string): void {
  const all = listLatexProjects().filter((p) => p.id !== id);
  writeStorage(KEYS.latexProjects, all);
}

export function listRejectionRecords(): StoredRejectionRecord[] {
  return readStorage<StoredRejectionRecord[]>(KEYS.rejections, []);
}

export function saveRejectionRecords(records: StoredRejectionRecord[]): void {
  writeStorage(KEYS.rejections, records);
}
