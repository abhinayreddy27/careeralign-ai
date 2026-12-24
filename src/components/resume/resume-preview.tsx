"use client";

import * as React from "react";
import { ResumeData, SectionKey } from "@/lib/schema/resume";
import { getTemplateById } from "@/lib/templates/registry";

interface ResumePreviewProps {
  data: ResumeData;
  templateId: string;
  className?: string;
}

export function ResumePreview({ data, templateId, className = "" }: ResumePreviewProps) {
  const tpl = getTemplateById(templateId);
  const { formatting, personalInfo, hiddenSections, sectionOrder, pageBreakBefore } = data;

  const isVisible = (key: SectionKey) => !hiddenSections.includes(key);
  const accent = formatting.accentColor || tpl.accentColor;

  // Paper dimensions in px at 96dpi scaled cleanly
  const isA4 = formatting.paperSize === "a4";
  const pageWidthMm = isA4 ? 210 : 215.9;
  const pageHeightMm = isA4 ? 297 : 279.4;

  const sectionHeadingClass =
    tpl.sectionStyle === "uppercase-rule"
      ? "uppercase tracking-wider font-bold border-b pb-0.5 mb-1.5"
      : tpl.sectionStyle === "underline"
        ? "font-bold border-b-2 pb-0.5 mb-1.5"
        : "font-semibold tracking-tight mb-1.5";

  const renderSection = (key: SectionKey) => {
    if (!isVisible(key)) return null;
    const hasBreak = pageBreakBefore.includes(key);

    const wrap = (content: React.ReactNode) => (
      <section
        key={key}
        style={{ breakBefore: hasBreak ? "page" : "auto" }}
        className={hasBreak ? "mt-6 pt-4 border-t-2 border-dashed border-slate-300" : "mt-3"}
      >
        {hasBreak && (
          <div className="text-[9px] uppercase tracking-widest text-slate-400 mb-2">
            Page Break
          </div>
        )}
        {content}
      </section>
    );

    switch (key) {
      case "personalInfo":
        return null; // Rendered as document header
      case "summary":
        if (!data.summary.trim()) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Professional Summary
            </h2>
            <p className="text-slate-800">{data.summary}</p>
          </>
        );
      case "objective":
        if (!data.objective.trim()) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Career Objective
            </h2>
            <p className="text-slate-800">{data.objective}</p>
          </>
        );
      case "education":
        if (data.education.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Education
            </h2>
            <div className="space-y-2">
              {data.education.map((edu) => (
                <div key={edu.id}>
                  <div className="flex justify-between items-baseline gap-2 font-semibold">
                    <span>
                      {edu.institution}
                      {edu.location ? `, ${edu.location}` : ""}
                    </span>
                    <span className="text-slate-600 shrink-0 text-[0.9em]">
                      {edu.startDate}
                      {edu.endDate ? ` – ${edu.endDate}` : ""}
                      {edu.completionStatus !== "completed" && edu.graduationYear
                        ? ` (${edu.completionStatus} ${edu.graduationYear})`
                        : ""}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline text-slate-700 italic">
                    <span>
                      {edu.degree}
                      {edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ""}
                    </span>
                    {edu.gpa && <span className="not-italic">GPA/Score: {edu.gpa}</span>}
                  </div>
                  {edu.coursework.length > 0 && (
                    <div className="text-[0.92em] text-slate-700 mt-0.5">
                      <span className="font-medium">Relevant Coursework:</span>{" "}
                      {edu.coursework.join(", ")}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        );
      case "experience":
        if (data.experience.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Work Experience
            </h2>
            <div className="space-y-2.5">
              {data.experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex justify-between items-baseline gap-2 font-semibold">
                    <span>
                      {exp.role} — {exp.company}
                    </span>
                    <span className="text-slate-600 shrink-0 text-[0.9em]">
                      {exp.startDate} – {exp.current ? "Present" : exp.endDate}
                    </span>
                  </div>
                  {exp.location && (
                    <div className="text-[0.9em] text-slate-600 italic">{exp.location}</div>
                  )}
                  {exp.bullets.length > 0 && (
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-800">
                      {exp.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </>
        );
      case "internships":
        if (data.internships.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Internships
            </h2>
            <div className="space-y-2">
              {data.internships.map((intern) => (
                <div key={intern.id}>
                  <div className="flex justify-between items-baseline gap-2 font-semibold">
                    <span>
                      {intern.role} — {intern.company}
                    </span>
                    <span className="text-slate-600 shrink-0 text-[0.9em]">
                      {intern.startDate} – {intern.current ? "Present" : intern.endDate}
                    </span>
                  </div>
                  {intern.location && (
                    <div className="text-[0.9em] text-slate-600 italic">{intern.location}</div>
                  )}
                  {intern.bullets.length > 0 && (
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-800">
                      {intern.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </>
        );
      case "technicalSkills":
        if (data.technicalSkills.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Technical Skills
            </h2>
            <div className="space-y-1 text-slate-800">
              {data.technicalSkills.map((cat) => (
                <div key={cat.id}>
                  <span className="font-semibold">{cat.category}:</span>{" "}
                  <span>{cat.items.join(", ")}</span>
                </div>
              ))}
            </div>
          </>
        );
      case "softSkills":
        if (data.softSkills.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Core Competencies
            </h2>
            <p className="text-slate-800">{data.softSkills.join(" • ")}</p>
          </>
        );
      case "academicProjects":
      case "personalProjects": {
        const list =
          key === "academicProjects" ? data.academicProjects : data.personalProjects;
        if (list.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              {key === "academicProjects" ? "Academic Projects" : "Projects"}
            </h2>
            <div className="space-y-2">
              {list.map((proj) => (
                <div key={proj.id}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="font-semibold">
                      {proj.title}
                      {proj.role ? ` (${proj.role})` : ""}
                      {proj.techStack.length > 0 && (
                        <span className="font-normal text-slate-600">
                          {" "}
                          | {proj.techStack.join(", ")}
                        </span>
                      )}
                    </span>
                    <span className="text-slate-600 shrink-0 text-[0.9em]">
                      {proj.startDate}
                      {proj.endDate ? ` – ${proj.endDate}` : ""}
                    </span>
                  </div>
                  {(proj.url || proj.repoUrl) && (
                    <div className="text-[0.88em] text-blue-700 underline space-x-3">
                      {proj.url && <a href={proj.url}>{proj.url}</a>}
                      {proj.repoUrl && <a href={proj.repoUrl}>{proj.repoUrl}</a>}
                    </div>
                  )}
                  {proj.bullets.length > 0 && (
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-800">
                      {proj.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </>
        );
      }
      case "certifications":
        if (data.certifications.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Certifications
            </h2>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-800">
              {data.certifications.map((c) => (
                <li key={c.id}>
                  <span className="font-semibold">{c.name}</span>
                  {c.issuer ? ` — ${c.issuer}` : ""}
                  {c.issueDate ? ` (${c.issueDate})` : ""}
                  {c.credentialId ? ` • ID: ${c.credentialId}` : ""}
                </li>
              ))}
            </ul>
          </>
        );
      case "achievements":
        if (data.achievements.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Achievements &amp; Awards
            </h2>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-800">
              {data.achievements.map((a) => (
                <li key={a.id}>
                  <span className="font-semibold">{a.title}</span>
                  {a.issuer ? ` — ${a.issuer}` : ""}
                  {a.date ? ` (${a.date})` : ""}
                  {a.description ? `: ${a.description}` : ""}
                </li>
              ))}
            </ul>
          </>
        );
      case "publications":
        if (data.publications.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Publications
            </h2>
            <ul className="list-disc pl-4 space-y-1 text-slate-800">
              {data.publications.map((p) => (
                <li key={p.id}>
                  <span className="font-semibold">{p.title}</span>
                  {p.venue ? `, ${p.venue}` : ""}
                  {p.date ? ` (${p.date})` : ""}
                  {p.authors ? ` — ${p.authors}` : ""}
                </li>
              ))}
            </ul>
          </>
        );
      case "volunteering":
        if (data.volunteering.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Volunteering
            </h2>
            <div className="space-y-1.5">
              {data.volunteering.map((v) => (
                <div key={v.id}>
                  <div className="flex justify-between font-semibold">
                    <span>
                      {v.role} — {v.organization}
                    </span>
                    <span className="text-slate-600 text-[0.9em]">
                      {v.startDate}
                      {v.endDate ? ` – ${v.endDate}` : ""}
                    </span>
                  </div>
                  {v.bullets.length > 0 && (
                    <ul className="list-disc pl-4 text-slate-800">
                      {v.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </>
        );
      case "memberships":
        if (data.memberships.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Professional Memberships
            </h2>
            <ul className="list-disc pl-4 text-slate-800">
              {data.memberships.map((m) => (
                <li key={m.id}>
                  <span className="font-semibold">{m.organization}</span>
                  {m.role ? ` — ${m.role}` : ""}
                  {m.startDate ? ` (${m.startDate}–${m.endDate || "Present"})` : ""}
                </li>
              ))}
            </ul>
          </>
        );
      case "languages":
        if (data.languages.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Languages
            </h2>
            <p className="text-slate-800">
              {data.languages
                .map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`)
                .join(" • ")}
            </p>
          </>
        );
      case "links":
        if (data.links.length === 0) return null;
        return wrap(
          <>
            <h2
              className={sectionHeadingClass}
              style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
            >
              Additional Links
            </h2>
            <div className="flex flex-wrap gap-3 text-blue-700 underline">
              {data.links.map((l) => (
                <a key={l.id} href={l.url}>
                  {l.label || l.url}
                </a>
              ))}
            </div>
          </>
        );
      case "customSections":
        if (data.customSections.length === 0) return null;
        return (
          <React.Fragment key="customSections">
            {data.customSections.map((cs) => (
              <section key={cs.id} className="mt-3">
                <h2
                  className={sectionHeadingClass}
                  style={{ borderColor: accent, color: accent, fontSize: `${formatting.fontSizePt + 0.5}pt` }}
                >
                  {cs.title}
                </h2>
                <div className="space-y-1.5">
                  {cs.items.map((item) => (
                    <div key={item.id}>
                      <div className="flex justify-between font-semibold">
                        <span>
                          {item.title}
                          {item.subtitle ? ` — ${item.subtitle}` : ""}
                        </span>
                        {item.date && (
                          <span className="text-slate-600 text-[0.9em]">{item.date}</span>
                        )}
                      </div>
                      {item.bullets.length > 0 && (
                        <ul className="list-disc pl-4 text-slate-800">
                          {item.bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </React.Fragment>
        );
      default:
        return null;
    }
  };

  const contactParts = [
    personalInfo.location,
    personalInfo.phone,
    personalInfo.email,
    personalInfo.linkedin,
    personalInfo.github,
    personalInfo.portfolio,
  ].filter((x) => x && x.trim().length > 0);

  return (
    <div
      id="resume-document-preview"
      className={`bg-white text-slate-900 shadow-md border border-slate-200 mx-auto ${className}`}
      style={{
        width: `${pageWidthMm}mm`,
        minHeight: `${pageHeightMm}mm`,
        padding: `${formatting.marginMm}mm`,
        fontFamily: formatting.fontFamily || tpl.fontPreference,
        fontSize: `${formatting.fontSizePt}pt`,
        lineHeight: formatting.lineHeight,
      }}
    >
      {/* Header */}
      <header
        className={
          tpl.headerAlignment === "center"
            ? "text-center border-b border-slate-300 pb-2.5"
            : "text-left border-b-2 pb-2.5"
        }
        style={tpl.headerAlignment === "left" ? { borderColor: accent } : undefined}
      >
        <h1
          className="font-bold tracking-tight"
          style={{ fontSize: `${formatting.fontSizePt + 7}pt`, color: accent }}
        >
          {personalInfo.fullName || "Your Full Name"}
        </h1>
        {personalInfo.headline && (
          <div className="text-slate-700 font-medium mt-0.5">
            {personalInfo.headline}
          </div>
        )}
        {contactParts.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[0.88em] text-slate-700 justify-center">
            {contactParts.map((part, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span aria-hidden="true">•</span>}
                <span>{part}</span>
              </React.Fragment>
            ))}
          </div>
        )}
      </header>

      {/* Sections */}
      <div>{sectionOrder.map((key) => renderSection(key))}</div>
    </div>
  );
}
