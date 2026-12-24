import { ResumeData } from "@/lib/schema/resume";

export interface AiSuggestionInput {
  id: string;
  targetSection: string;
  targetItemId?: string;
  originalText: string;
  suggestedText: string;
  reason: string;
}

export type ApplySuggestionResult =
  | { applied: true; updatedResume: ResumeData; previousResume: ResumeData }
  | { applied: false; reason: string };

export function applyAiSuggestion(
  resume: ResumeData,
  suggestion: AiSuggestionInput
): ApplySuggestionResult {
  const previousResume = structuredClone(resume);
  const next = structuredClone(resume);
  const orig = suggestion.originalText.trim();
  const nextText = suggestion.suggestedText.trim();

  if (!nextText || orig === nextText) {
    return { applied: false, reason: "Suggested text is empty or identical to original." };
  }

  const section = suggestion.targetSection.toLowerCase();

  if (section === "summary") {
    if (next.summary.trim() !== orig && orig !== "") {
      return { applied: false, reason: "Summary changed since suggestion was generated (stale)." };
    }
    next.summary = nextText;
    return { applied: true, updatedResume: next, previousResume };
  }

  if (section === "objective") {
    if (next.objective.trim() !== orig && orig !== "") {
      return { applied: false, reason: "Objective changed since suggestion was generated (stale)." };
    }
    next.objective = nextText;
    return { applied: true, updatedResume: next, previousResume };
  }

  if (section === "experience" || section === "internships") {
    let matched = false;
    const key = section as "experience" | "internships";
    next[key] = next[key].map((entry) => {
      if (suggestion.targetItemId && entry.id !== suggestion.targetItemId) return entry;
      return {
        ...entry,
        bullets: entry.bullets.map((b) => {
          if (b.trim() === orig) {
            matched = true;
            return nextText;
          }
          return b;
        }),
      };
    });
    if (!matched) {
      return {
        applied: false,
        reason: `Original bullet not found in ${section} (stale or modified).`,
      };
    }
    return { applied: true, updatedResume: next, previousResume };
  }

  if (section === "projects" || section === "academicprojects" || section === "personalprojects") {
    let matched = false;
    const keys: Array<"academicProjects" | "personalProjects"> =
      section === "academicprojects"
        ? ["academicProjects"]
        : section === "personalprojects"
          ? ["personalProjects"]
          : ["academicProjects", "personalProjects"];

    for (const k of keys) {
      next[k] = next[k].map((proj) => {
        if (suggestion.targetItemId && proj.id !== suggestion.targetItemId) return proj;
        return {
          ...proj,
          bullets: proj.bullets.map((b) => {
            if (b.trim() === orig) {
              matched = true;
              return nextText;
            }
            return b;
          }),
        };
      });
    }
    if (!matched) {
      return {
        applied: false,
        reason: "Original project bullet not found (stale or modified).",
      };
    }
    return { applied: true, updatedResume: next, previousResume };
  }

  if (section === "technicalskills") {
    let matched = false;
    next.technicalSkills = next.technicalSkills.map((cat) => {
      if (suggestion.targetItemId && cat.id !== suggestion.targetItemId) return cat;
      const currentJoined = cat.items.join(", ");
      if (currentJoined.trim() === orig || `${cat.category}: ${currentJoined}`.trim() === orig) {
        matched = true;
        const cleaned = nextText.replace(/^[^:]+:\s*/, "");
        return {
          ...cat,
          items: cleaned
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        };
      }
      return cat;
    });
    if (!matched) {
      return {
        applied: false,
        reason: "Original skill category text not found in Technical Skills (stale or unsupported format).",
      };
    }
    return { applied: true, updatedResume: next, previousResume };
  }

  return {
    applied: false,
    reason: `Suggestion target "${suggestion.targetSection}" is not supported for automatic application.`,
  };
}
