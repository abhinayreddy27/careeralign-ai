export type SupportedLocale = "en" | "de" | "fr" | "es";

export const MULTILINGUAL_SECTION_TITLES: Record<
  SupportedLocale,
  Record<string, string>
> = {
  en: {
    summary: "Professional Summary",
    education: "Education",
    experience: "Work Experience",
    skills: "Technical Skills",
    projects: "Projects",
  },
  de: {
    summary: "Kurzprofil",
    education: "Ausbildung",
    experience: "Berufserfahrung",
    skills: "Kenntnisse",
    projects: "Projekte",
  },
  fr: {
    summary: "Profil Professionnel",
    education: "Formation",
    experience: "Expérience Professionnelle",
    skills: "Compétences Techniques",
    projects: "Projets",
  },
  es: {
    summary: "Resumen Profesional",
    education: "Educación",
    experience: "Experiencia Laboral",
    skills: "Habilidades Técnicas",
    projects: "Proyectos",
  },
};

export function formatLocalizedDate(
  isoOrYm: string,
  locale: SupportedLocale = "en"
): string {
  if (!isoOrYm) return "";
  if (isoOrYm.toLowerCase() === "present") return "Present";
  const normalized = /^\d{4}-\d{2}$/.test(isoOrYm) ? `${isoOrYm}-01` : isoOrYm;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return isoOrYm;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
  }).format(d);
}

export function formatInternationalPhone(raw: string): string {
  const cleaned = raw.trim().replace(/[^\d+]/g, "");
  if (!cleaned) return "";
  if (cleaned.startsWith("+91") && cleaned.length === 13) {
    return `+91 ${cleaned.slice(3, 8)} ${cleaned.slice(8)}`;
  }
  if (cleaned.startsWith("+1") && cleaned.length === 12) {
    return `+1 (${cleaned.slice(2, 5)}) ${cleaned.slice(5, 8)}-${cleaned.slice(8)}`;
  }
  return raw.trim();
}
