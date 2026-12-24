import { ResumeData, SectionKey } from "@/lib/schema/resume";

export function generatePlainText(data: ResumeData): string {
  const lines: string[] = [];
  const p = data.personalInfo;
  lines.push(p.fullName || "Your Name");
  if (p.headline) lines.push(p.headline);
  const contacts = [p.location, p.phone, p.email, p.linkedin, p.github, p.portfolio]
    .filter(Boolean)
    .join(" | ");
  if (contacts) lines.push(contacts);
  lines.push("");

  const isVisible = (k: SectionKey) => !data.hiddenSections.includes(k);

  for (const key of data.sectionOrder) {
    if (!isVisible(key)) continue;
    if (key === "summary" && data.summary) lines.push("PROFESSIONAL SUMMARY", data.summary, "");
    else if (key === "objective" && data.objective) lines.push("CAREER OBJECTIVE", data.objective, "");
    else if (key === "education" && data.education.length) {
      lines.push("EDUCATION");
      data.education.forEach((e) =>
        lines.push(`${e.institution} — ${e.degree} ${e.fieldOfStudy} (${e.startDate} - ${e.endDate || e.graduationYear})`)
      );
      lines.push("");
    } else if (key === "experience" && data.experience.length) {
      lines.push("WORK EXPERIENCE");
      data.experience.forEach((exp) => {
        lines.push(`${exp.role} at ${exp.company} (${exp.startDate} - ${exp.current ? "Present" : exp.endDate})`);
        exp.bullets.forEach((b) => lines.push(`  * ${b}`));
      });
      lines.push("");
    } else if (key === "internships" && data.internships.length) {
      lines.push("INTERNSHIPS");
      data.internships.forEach((i) => {
        lines.push(`${i.role} at ${i.company}`);
        i.bullets.forEach((b) => lines.push(`  * ${b}`));
      });
      lines.push("");
    } else if (key === "technicalSkills" && data.technicalSkills.length) {
      lines.push("TECHNICAL SKILLS");
      data.technicalSkills.forEach((cat) => lines.push(`${cat.category}: ${cat.items.join(", ")}`));
      lines.push("");
    } else if (key === "softSkills" && data.softSkills.length) {
      lines.push("CORE COMPETENCIES", data.softSkills.join(", "), "");
    } else if (key === "academicProjects" && data.academicProjects.length) {
      lines.push("ACADEMIC PROJECTS");
      data.academicProjects.forEach((pr) => {
        lines.push(pr.title);
        pr.bullets.forEach((b) => lines.push(`  * ${b}`));
      });
      lines.push("");
    } else if (key === "personalProjects" && data.personalProjects.length) {
      lines.push("PROJECTS");
      data.personalProjects.forEach((pr) => {
        lines.push(pr.title);
        pr.bullets.forEach((b) => lines.push(`  * ${b}`));
      });
      lines.push("");
    } else if (key === "certifications" && data.certifications.length) {
      lines.push("CERTIFICATIONS");
      data.certifications.forEach((c) => lines.push(`* ${c.name}`));
      lines.push("");
    } else if (key === "achievements" && data.achievements.length) {
      lines.push("ACHIEVEMENTS");
      data.achievements.forEach((a) => lines.push(`* ${a.title}`));
      lines.push("");
    } else if (key === "publications" && data.publications.length) {
      lines.push("PUBLICATIONS");
      data.publications.forEach((pub) => lines.push(`* ${pub.title}`));
      lines.push("");
    } else if (key === "volunteering" && data.volunteering.length) {
      lines.push("VOLUNTEERING");
      data.volunteering.forEach((v) => lines.push(`${v.role} — ${v.organization}`));
      lines.push("");
    } else if (key === "memberships" && data.memberships.length) {
      lines.push("PROFESSIONAL MEMBERSHIPS");
      data.memberships.forEach((m) => lines.push(`* ${m.organization}`));
      lines.push("");
    } else if (key === "languages" && data.languages.length) {
      lines.push("LANGUAGES", data.languages.map((l) => `${l.language} (${l.proficiency})`).join(", "), "");
    } else if (key === "links" && data.links.length) {
      lines.push("LINKS");
      data.links.forEach((l) => lines.push(`${l.label || l.url}: ${l.url}`));
      lines.push("");
    } else if (key === "customSections" && data.customSections.length) {
      data.customSections.forEach((cs) => {
        lines.push(cs.title.toUpperCase());
        cs.items.forEach((item) => lines.push(`${item.title} ${item.subtitle}`));
        lines.push("");
      });
    }
  }
  return lines.join("\n");
}

export function generateMarkdown(data: ResumeData): string {
  const p = data.personalInfo;
  const out: string[] = [`# ${p.fullName || "Your Name"}`];
  if (p.headline) out.push(`**${p.headline}**`);
  const contacts = [p.location, p.phone, p.email, p.linkedin, p.github].filter(Boolean).join(" | ");
  if (contacts) out.push(contacts);
  out.push("");
  out.push(
    generatePlainText({
      ...data,
      personalInfo: {
        fullName: "",
        headline: "",
        email: "",
        phone: "",
        location: "",
        linkedin: "",
        github: "",
        portfolio: "",
      },
    })
  );
  return out.join("\n");
}

export function generateHtmlDocument(data: ResumeData): string {
  const p = data.personalInfo;
  const escape = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const isVisible = (k: SectionKey) => !data.hiddenSections.includes(k);
  const bodySections: string[] = [];

  for (const key of data.sectionOrder) {
    if (!isVisible(key)) continue;
    if (key === "summary" && data.summary) bodySections.push(`<h2>Professional Summary</h2><p>${escape(data.summary)}</p>`);
    else if (key === "objective" && data.objective) bodySections.push(`<h2>Career Objective</h2><p>${escape(data.objective)}</p>`);
    else if (key === "experience" && data.experience.length) {
      bodySections.push(`<h2>Work Experience</h2>${data.experience.map((e) => `<p><strong>${escape(e.role)} — ${escape(e.company)}</strong> (${escape(e.startDate)} – ${e.current ? "Present" : escape(e.endDate)})</p><ul>${e.bullets.map((b) => `<li>${escape(b)}</li>`).join("")}</ul>`).join("")}`);
    } else if (key === "education" && data.education.length) {
      bodySections.push(`<h2>Education</h2>${data.education.map((e) => `<p><strong>${escape(e.institution)}</strong> — ${escape(e.degree)} ${escape(e.fieldOfStudy)}</p>`).join("")}`);
    } else if (key === "technicalSkills" && data.technicalSkills.length) {
      bodySections.push(`<h2>Technical Skills</h2><ul>${data.technicalSkills.map((c) => `<li><strong>${escape(c.category)}:</strong> ${escape(c.items.join(", "))}</li>`).join("")}</ul>`);
    } else if (key === "languages" && data.languages.length) {
      bodySections.push(`<h2>Languages</h2><p>${escape(data.languages.map((l) => `${l.language} (${l.proficiency})`).join(" • "))}</p>`);
    } else if (key === "certifications" && data.certifications.length) {
      bodySections.push(`<h2>Certifications</h2><ul>${data.certifications.map((c) => `<li>${escape(c.name)}</li>`).join("")}</ul>`);
    } else if (key === "achievements" && data.achievements.length) {
      bodySections.push(`<h2>Achievements</h2><ul>${data.achievements.map((a) => `<li>${escape(a.title)}</li>`).join("")}</ul>`);
    } else if (key === "publications" && data.publications.length) {
      bodySections.push(`<h2>Publications</h2><ul>${data.publications.map((pub) => `<li>${escape(pub.title)}</li>`).join("")}</ul>`);
    }
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escape(p.fullName || "Resume")}</title>
<style>
  body { font-family: Inter, Arial, sans-serif; max-width: 800px; margin: 40px auto; color: #0f172a; line-height: 1.45; }
  h1 { margin-bottom: 4px; }
  h2 { border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin-top: 20px; font-size: 14px; text-transform: uppercase; }
</style>
</head>
<body>
  <h1>${escape(p.fullName || "Your Name")}</h1>
  <p>${escape([p.location, p.phone, p.email, p.linkedin, p.github].filter(Boolean).join(" | "))}</p>
  ${bodySections.join("\n  ")}
</body>
</html>`;
}
