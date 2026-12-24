import { describe, expect, it } from "vitest";
import {
  calculateResumeCompleteness,
  createEmptyResume,
  ResumeDataSchema,
  SAMPLE_EXPERIENCED_RESUME,
  SAMPLE_FRESHER_RESUME,
} from "@/lib/schema/resume";
import { getTemplateById, RESUME_TEMPLATES } from "@/lib/templates/registry";

describe("Resume Schema & Templates", () => {
  it("validates sample experienced and fresher resumes", () => {
    expect(ResumeDataSchema.safeParse(SAMPLE_EXPERIENCED_RESUME).success).toBe(true);
    expect(ResumeDataSchema.safeParse(SAMPLE_FRESHER_RESUME).success).toBe(true);
  });

  it("scores fresher resume completeness without requiring work experience", () => {
    const comp = calculateResumeCompleteness(SAMPLE_FRESHER_RESUME);
    expect(comp.score).toBeGreaterThanOrEqual(85);
  });

  it("creates empty resume with fresher mode defaults", () => {
    const empty = createEmptyResume(true);
    expect(empty.fresherMode).toBe(true);
    expect(empty.hiddenSections).toContain("experience");
  });

  it("includes all 16+ required templates with attribution and license", () => {
    expect(RESUME_TEMPLATES.length).toBeGreaterThanOrEqual(16);
    const jakes = getTemplateById("jakes-resume");
    expect(jakes.licenseName).toBe("MIT");
    expect(jakes.attribution).toContain("Jake Gutierrez");
    expect(getTemplateById("indian-fresher").isAtsFriendly).toBe(true);
  });
});
