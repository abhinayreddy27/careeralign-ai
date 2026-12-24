import fs from "fs";
import path from "path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFFont, PDFName, PDFString, StandardFonts, rgb } from "pdf-lib";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import JSZip from "jszip";
import { ResumeData, SectionKey } from "@/lib/schema/resume";
import { generateLatexFromResume } from "@/lib/latex/generator";
import { getTemplateById } from "@/lib/templates/registry";

function hexToRgbUnit(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [0.06, 0.09, 0.16];
  return [
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255,
  ];
}

function loadDejaVuFontBytes(filename: string): Uint8Array | null {
  try {
    const p = path.join(process.cwd(), "node_modules", "dejavu-fonts-ttf", "ttf", filename);
    if (fs.existsSync(p)) {
      return new Uint8Array(fs.readFileSync(p));
    }
  } catch {
    // fallback to standard font
  }
  return null;
}

function wrapTextByWidth(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generatePdfBytes(
  data: ResumeData,
  templateId = "traditional-ats"
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const tpl = getTemplateById(templateId);
  pdfDoc.setTitle(`${data.personalInfo.fullName || "Resume"} — ${tpl.name}`);
  pdfDoc.setCreator("CareerAlign AI");

  const isA4 = data.formatting.paperSize === "a4";
  const pageWidth = isA4 ? 595.28 : 612;
  const pageHeight = isA4 ? 841.89 : 792;
  const margin = Math.max(24, Math.min(72, data.formatting.marginMm * 2.8346));
  const contentWidth = pageWidth - margin * 2;
  const baseFontSize = data.formatting.fontSizePt || 10;
  const lineSpacing = data.formatting.lineHeight || 1.3;
  const accentRgb = hexToRgbUnit(data.formatting.accentColor || tpl.accentColor);

  const prefFont = data.formatting.fontFamily || tpl.fontPreference;
  const useSerif = prefFont === "Georgia" || prefFont === "Times New Roman";
  const useMono = prefFont === "JetBrains Mono";

  const regularBytes = loadDejaVuFontBytes(
    useMono ? "DejaVuSansMono.ttf" : useSerif ? "DejaVuSerif.ttf" : "DejaVuSans.ttf"
  );
  const boldBytes = loadDejaVuFontBytes(
    useMono
      ? "DejaVuSansMono-Bold.ttf"
      : useSerif
        ? "DejaVuSerif-Bold.ttf"
        : "DejaVuSans-Bold.ttf"
  );

  const fontRegular = regularBytes
    ? await pdfDoc.embedFont(regularBytes, { subset: true })
    : await pdfDoc.embedFont(useSerif ? StandardFonts.TimesRoman : StandardFonts.Helvetica);
  const fontBold = boldBytes
    ? await pdfDoc.embedFont(boldBytes, { subset: true })
    : await pdfDoc.embedFont(useSerif ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const newPage = () => {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    y = pageHeight - margin;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      newPage();
    }
  };

  const addLinkAnnotation = (x: number, yPos: number, w: number, h: number, uri: string) => {
    if (!uri || (!uri.startsWith("http") && !uri.startsWith("mailto:"))) return;
    const linkAnnot = pdfDoc.context.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [x, yPos - 2, x + w, yPos + h],
      Border: [0, 0, 0],
      A: {
        Type: "Action",
        S: "URI",
        URI: PDFString.of(uri),
      },
    });
    const ref = pdfDoc.context.register(linkAnnot);
    const existing = page.node.lookup(PDFName.of("Annots"));
    if (existing && "push" in existing) {
      (existing as { push: (r: unknown) => void }).push(ref);
    } else {
      page.node.set(PDFName.of("Annots"), pdfDoc.context.obj([ref]));
    }
  };

  const drawTextLine = (
    text: string,
    opts: {
      size?: number;
      bold?: boolean;
      indent?: number;
      align?: "left" | "center";
      color?: [number, number, number];
      linkUri?: string;
    } = {}
  ) => {
    const size = opts.size ?? baseFontSize;
    const font = opts.bold ? fontBold : fontRegular;
    const indent = opts.indent ?? 0;
    const lineStep = size * lineSpacing;
    const lines = wrapTextByWidth(text, font, size, Math.max(80, contentWidth - indent));
    for (const line of lines) {
      ensureSpace(lineStep + 2);
      const lineWidth = font.widthOfTextAtSize(line, size);
      const x =
        opts.align === "center"
          ? Math.max(margin, (pageWidth - lineWidth) / 2)
          : margin + indent;
      page.drawText(line, {
        x,
        y,
        size,
        font,
        color: opts.color ? rgb(...opts.color) : rgb(0.08, 0.1, 0.14),
      });
      if (opts.linkUri) {
        addLinkAnnotation(x, y, lineWidth, size, opts.linkUri);
      }
      y -= lineStep;
    }
  };

  const drawHeading = (title: string) => {
    ensureSpace(26);
    y -= 6;
    const label =
      tpl.sectionStyle === "uppercase-rule" ? title.toUpperCase() : title;
    drawTextLine(label, {
      size: baseFontSize + 1,
      bold: true,
      color: accentRgb,
    });
    if (tpl.sectionStyle !== "minimal") {
      page.drawLine({
        start: { x: margin, y: y + 3 },
        end: { x: pageWidth - margin, y: y + 3 },
        thickness: tpl.sectionStyle === "underline" ? 1.2 : 0.75,
        color: rgb(...accentRgb),
      });
    }
    y -= 4;
  };

  // Header
  const p = data.personalInfo;
  const headerAlign = tpl.headerAlignment === "center" ? "center" : "left";
  drawTextLine(p.fullName || "Your Name", {
    size: baseFontSize + 7,
    bold: true,
    align: headerAlign,
    color: accentRgb,
  });
  if (p.headline) {
    drawTextLine(p.headline, {
      size: baseFontSize + 0.5,
      align: headerAlign,
      color: [0.25, 0.3, 0.4],
    });
  }
  const contactParts = [p.location, p.phone, p.email, p.linkedin, p.github, p.portfolio].filter(
    (x) => x && x.trim()
  );
  if (contactParts.length > 0) {
    drawTextLine(contactParts.join("  •  "), {
      size: Math.max(8, baseFontSize - 1),
      align: headerAlign,
      color: [0.28, 0.33, 0.42],
    });
  }
  if (p.email) {
    drawTextLine(`Email: ${p.email}`, {
      size: Math.max(8, baseFontSize - 1.5),
      align: headerAlign,
      color: accentRgb,
      linkUri: `mailto:${p.email}`,
    });
  }
  if (p.linkedin || p.github || p.portfolio) {
    const primaryUrl = p.linkedin || p.github || p.portfolio;
    drawTextLine(primaryUrl, {
      size: Math.max(8, baseFontSize - 1.5),
      align: headerAlign,
      color: accentRgb,
      linkUri: primaryUrl,
    });
  }

  const isVisible = (k: SectionKey) => !data.hiddenSections.includes(k);

  for (const key of data.sectionOrder) {
    if (!isVisible(key)) continue;
    if (data.pageBreakBefore.includes(key)) {
      newPage();
    }

    if (key === "summary" && data.summary.trim()) {
      drawHeading("Professional Summary");
      drawTextLine(data.summary);
    } else if (key === "objective" && data.objective.trim()) {
      drawHeading("Career Objective");
      drawTextLine(data.objective);
    } else if (key === "education" && data.education.length > 0) {
      drawHeading("Education");
      for (const edu of data.education) {
        drawTextLine(
          `${edu.institution}${edu.location ? `, ${edu.location}` : ""} (${edu.startDate} – ${edu.endDate || edu.graduationYear})`,
          { bold: true }
        );
        drawTextLine(
          `${edu.degree}${edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ""}${edu.gpa ? ` | GPA: ${edu.gpa}` : ""}`,
          { size: Math.max(8.5, baseFontSize - 0.5) }
        );
        if (edu.coursework.length > 0) {
          drawTextLine(`Coursework: ${edu.coursework.join(", ")}`, {
            size: Math.max(8.5, baseFontSize - 1),
            indent: 8,
          });
        }
      }
    } else if (key === "experience" && data.experience.length > 0) {
      drawHeading("Work Experience");
      for (const exp of data.experience) {
        drawTextLine(
          `${exp.role} — ${exp.company} (${exp.startDate} – ${exp.current ? "Present" : exp.endDate})`,
          { bold: true }
        );
        if (exp.location) {
          drawTextLine(exp.location, {
            size: Math.max(8.5, baseFontSize - 1),
            color: [0.35, 0.4, 0.48],
          });
        }
        for (const b of exp.bullets) {
          drawTextLine(`• ${b}`, { size: Math.max(8.5, baseFontSize - 0.5), indent: 10 });
        }
      }
    } else if (key === "internships" && data.internships.length > 0) {
      drawHeading("Internships");
      for (const intern of data.internships) {
        drawTextLine(
          `${intern.role} — ${intern.company} (${intern.startDate} – ${intern.current ? "Present" : intern.endDate})`,
          { bold: true }
        );
        for (const b of intern.bullets) {
          drawTextLine(`• ${b}`, { size: Math.max(8.5, baseFontSize - 0.5), indent: 10 });
        }
      }
    } else if (
      (key === "academicProjects" && data.academicProjects.length > 0) ||
      (key === "personalProjects" && data.personalProjects.length > 0)
    ) {
      const list = key === "academicProjects" ? data.academicProjects : data.personalProjects;
      drawHeading(key === "academicProjects" ? "Academic Projects" : "Projects");
      for (const proj of list) {
        drawTextLine(
          `${proj.title}${proj.techStack.length > 0 ? ` | ${proj.techStack.join(", ")}` : ""}`,
          { bold: true, linkUri: proj.url || proj.repoUrl || undefined }
        );
        for (const b of proj.bullets) {
          drawTextLine(`• ${b}`, { size: Math.max(8.5, baseFontSize - 0.5), indent: 10 });
        }
      }
    } else if (key === "technicalSkills" && data.technicalSkills.length > 0) {
      drawHeading("Technical Skills");
      for (const cat of data.technicalSkills) {
        drawTextLine(`${cat.category}: ${cat.items.join(", ")}`, {
          size: Math.max(8.5, baseFontSize - 0.5),
        });
      }
    } else if (key === "softSkills" && data.softSkills.length > 0) {
      drawHeading("Core Competencies");
      drawTextLine(data.softSkills.join(" • "));
    } else if (key === "certifications" && data.certifications.length > 0) {
      drawHeading("Certifications");
      for (const c of data.certifications) {
        drawTextLine(
          `• ${c.name}${c.issuer ? ` (${c.issuer})` : ""}${c.issueDate ? ` — ${c.issueDate}` : ""}`,
          { indent: 8 }
        );
      }
    } else if (key === "achievements" && data.achievements.length > 0) {
      drawHeading("Achievements");
      for (const a of data.achievements) {
        drawTextLine(`• ${a.title}${a.description ? `: ${a.description}` : ""}`, { indent: 8 });
      }
    } else if (key === "publications" && data.publications.length > 0) {
      drawHeading("Publications");
      for (const pub of data.publications) {
        drawTextLine(
          `• ${pub.title}${pub.venue ? `, ${pub.venue}` : ""}${pub.date ? ` (${pub.date})` : ""}`,
          { indent: 8, linkUri: pub.url || undefined }
        );
      }
    } else if (key === "volunteering" && data.volunteering.length > 0) {
      drawHeading("Volunteering");
      for (const v of data.volunteering) {
        drawTextLine(`${v.role} — ${v.organization} (${v.startDate} – ${v.endDate})`, {
          bold: true,
        });
        for (const b of v.bullets) {
          drawTextLine(`• ${b}`, { indent: 10 });
        }
      }
    } else if (key === "memberships" && data.memberships.length > 0) {
      drawHeading("Professional Memberships");
      for (const m of data.memberships) {
        drawTextLine(
          `• ${m.organization}${m.role ? ` — ${m.role}` : ""}${m.startDate ? ` (${m.startDate}–${m.endDate || "Present"})` : ""}`,
          { indent: 8 }
        );
      }
    } else if (key === "languages" && data.languages.length > 0) {
      drawHeading("Languages");
      drawTextLine(
        data.languages
          .map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`)
          .join(" • ")
      );
    } else if (key === "links" && data.links.length > 0) {
      drawHeading("Links");
      for (const l of data.links) {
        drawTextLine(`${l.label || l.url}: ${l.url}`, {
          color: accentRgb,
          linkUri: l.url,
        });
      }
    } else if (key === "customSections" && data.customSections.length > 0) {
      for (const cs of data.customSections) {
        drawHeading(cs.title);
        for (const item of cs.items) {
          drawTextLine(
            `${item.title}${item.subtitle ? ` — ${item.subtitle}` : ""}${item.date ? ` (${item.date})` : ""}`,
            { bold: true }
          );
          for (const b of item.bullets) {
            drawTextLine(`• ${b}`, { indent: 10 });
          }
        }
      }
    }
  }

  return pdfDoc.save({ useObjectStreams: false });
}

export async function generateDocxBytes(
  data: ResumeData,
  templateId = "traditional-ats"
): Promise<Uint8Array> {
  const tpl = getTemplateById(templateId);
  const accentHex = (data.formatting.accentColor || tpl.accentColor).replace("#", "");
  const headerAlign =
    tpl.headerAlignment === "center" ? AlignmentType.CENTER : AlignmentType.LEFT;
  const fontFamily = data.formatting.fontFamily || tpl.fontPreference;
  const halfPt = Math.round((data.formatting.fontSizePt || 10) * 2);
  const marginTwips = Math.round((data.formatting.marginMm || 14) * 56.7);

  const children: Paragraph[] = [];
  const p = data.personalInfo;

  children.push(
    new Paragraph({
      alignment: headerAlign,
      children: [
        new TextRun({
          text: p.fullName || "Your Name",
          bold: true,
          size: halfPt + 12,
          color: accentHex,
          font: fontFamily,
        }),
      ],
    })
  );

  if (p.headline) {
    children.push(
      new Paragraph({
        alignment: headerAlign,
        children: [
          new TextRun({
            text: p.headline,
            italics: tpl.headerAlignment === "center",
            size: halfPt,
            font: fontFamily,
          }),
        ],
      })
    );
  }

  const contactLine = [p.location, p.phone, p.email, p.linkedin, p.github, p.portfolio]
    .filter(Boolean)
    .join("  |  ");
  if (contactLine) {
    children.push(
      new Paragraph({
        alignment: headerAlign,
        spacing: { after: 160 },
        children: [new TextRun({ text: contactLine, size: Math.max(16, halfPt - 2), font: fontFamily })],
      })
    );
  }

  const addSectionTitle = (title: string, pageBreakBefore = false) => {
    const label = tpl.sectionStyle === "uppercase-rule" ? title.toUpperCase() : title;
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        pageBreakBefore,
        spacing: { before: 160, after: 80 },
        border:
          tpl.sectionStyle === "minimal"
            ? undefined
            : {
                bottom: {
                  style: tpl.sectionStyle === "underline" ? BorderStyle.DOUBLE : BorderStyle.SINGLE,
                  size: 6,
                  color: accentHex,
                },
              },
        children: [
          new TextRun({
            text: label,
            bold: true,
            size: halfPt + 2,
            color: accentHex,
            font: fontFamily,
          }),
        ],
      })
    );
  };

  const isVisible = (k: SectionKey) => !data.hiddenSections.includes(k);

  for (const key of data.sectionOrder) {
    if (!isVisible(key)) continue;
    const pb = data.pageBreakBefore.includes(key);

    if (key === "summary" && data.summary.trim()) {
      addSectionTitle("Professional Summary", pb);
      children.push(new Paragraph({ children: [new TextRun({ text: data.summary, size: halfPt, font: fontFamily })] }));
    } else if (key === "objective" && data.objective.trim()) {
      addSectionTitle("Career Objective", pb);
      children.push(new Paragraph({ children: [new TextRun({ text: data.objective, size: halfPt, font: fontFamily })] }));
    } else if (key === "education" && data.education.length > 0) {
      addSectionTitle("Education", pb);
      for (const edu of data.education) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: edu.institution, bold: true, size: halfPt, font: fontFamily }),
              new TextRun({
                text: ` — ${edu.degree} ${edu.fieldOfStudy} (${edu.startDate}–${edu.endDate || edu.graduationYear})${edu.gpa ? ` | GPA: ${edu.gpa}` : ""}`,
                size: halfPt,
                font: fontFamily,
              }),
            ],
          })
        );
      }
    } else if (key === "experience" && data.experience.length > 0) {
      addSectionTitle("Work Experience", pb);
      for (const exp of data.experience) {
        children.push(
          new Paragraph({
            spacing: { before: 80 },
            children: [
              new TextRun({ text: `${exp.role} — ${exp.company}`, bold: true, size: halfPt, font: fontFamily }),
              new TextRun({
                text: ` (${exp.startDate} – ${exp.current ? "Present" : exp.endDate})`,
                size: halfPt - 1,
                font: fontFamily,
              }),
            ],
          })
        );
        for (const b of exp.bullets) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              children: [new TextRun({ text: b, size: halfPt, font: fontFamily })],
            })
          );
        }
      }
    } else if (key === "internships" && data.internships.length > 0) {
      addSectionTitle("Internships", pb);
      for (const intern of data.internships) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${intern.role} — ${intern.company}`, bold: true, size: halfPt, font: fontFamily }),
            ],
          })
        );
        for (const b of intern.bullets) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              children: [new TextRun({ text: b, size: halfPt, font: fontFamily })],
            })
          );
        }
      }
    } else if (key === "technicalSkills" && data.technicalSkills.length > 0) {
      addSectionTitle("Technical Skills", pb);
      for (const cat of data.technicalSkills) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${cat.category}: `, bold: true, size: halfPt, font: fontFamily }),
              new TextRun({ text: cat.items.join(", "), size: halfPt, font: fontFamily }),
            ],
          })
        );
      }
    } else if (key === "softSkills" && data.softSkills.length > 0) {
      addSectionTitle("Core Competencies", pb);
      children.push(new Paragraph({ children: [new TextRun({ text: data.softSkills.join(" • "), size: halfPt, font: fontFamily })] }));
    } else if (
      (key === "academicProjects" && data.academicProjects.length > 0) ||
      (key === "personalProjects" && data.personalProjects.length > 0)
    ) {
      const list = key === "academicProjects" ? data.academicProjects : data.personalProjects;
      addSectionTitle(key === "academicProjects" ? "Academic Projects" : "Projects", pb);
      for (const proj of list) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: proj.title, bold: true, size: halfPt, font: fontFamily }),
              new TextRun({
                text: proj.techStack.length ? ` | ${proj.techStack.join(", ")}` : "",
                size: halfPt - 1,
                font: fontFamily,
              }),
            ],
          })
        );
        for (const b of proj.bullets) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              children: [new TextRun({ text: b, size: halfPt, font: fontFamily })],
            })
          );
        }
      }
    } else if (key === "certifications" && data.certifications.length > 0) {
      addSectionTitle("Certifications", pb);
      for (const c of data.certifications) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: `${c.name}${c.issuer ? ` — ${c.issuer}` : ""}${c.issueDate ? ` (${c.issueDate})` : ""}`, size: halfPt, font: fontFamily })],
          })
        );
      }
    } else if (key === "achievements" && data.achievements.length > 0) {
      addSectionTitle("Achievements", pb);
      for (const a of data.achievements) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: `${a.title}${a.description ? `: ${a.description}` : ""}`, size: halfPt, font: fontFamily })],
          })
        );
      }
    } else if (key === "publications" && data.publications.length > 0) {
      addSectionTitle("Publications", pb);
      for (const pub of data.publications) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: `${pub.title}${pub.venue ? `, ${pub.venue}` : ""}${pub.date ? ` (${pub.date})` : ""}`, size: halfPt, font: fontFamily })],
          })
        );
      }
    } else if (key === "volunteering" && data.volunteering.length > 0) {
      addSectionTitle("Volunteering", pb);
      for (const v of data.volunteering) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `${v.role} — ${v.organization}`, bold: true, size: halfPt, font: fontFamily })],
          })
        );
        for (const b of v.bullets) {
          children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: b, size: halfPt, font: fontFamily })] }));
        }
      }
    } else if (key === "memberships" && data.memberships.length > 0) {
      addSectionTitle("Professional Memberships", pb);
      for (const m of data.memberships) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: `${m.organization}${m.role ? ` — ${m.role}` : ""}`, size: halfPt, font: fontFamily })],
          })
        );
      }
    } else if (key === "languages" && data.languages.length > 0) {
      addSectionTitle("Languages", pb);
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: data.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`).join(" • "),
              size: halfPt,
              font: fontFamily,
            }),
          ],
        })
      );
    } else if (key === "links" && data.links.length > 0) {
      addSectionTitle("Links", pb);
      for (const l of data.links) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [
              l.url.startsWith("http")
                ? new ExternalHyperlink({
                    link: l.url,
                    children: [new TextRun({ text: l.label || l.url, style: "Hyperlink", size: halfPt })],
                  })
                : new TextRun({ text: `${l.label}: ${l.url}`, size: halfPt, font: fontFamily }),
            ],
          })
        );
      }
    } else if (key === "customSections" && data.customSections.length > 0) {
      for (const cs of data.customSections) {
        addSectionTitle(cs.title, pb);
        for (const item of cs.items) {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: `${item.title}${item.subtitle ? ` — ${item.subtitle}` : ""}`, bold: true, size: halfPt, font: fontFamily })],
            })
          );
          for (const b of item.bullets) {
            children.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: b, size: halfPt, font: fontFamily })] }));
          }
        }
      }
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: marginTwips, bottom: marginTwips, left: marginTwips, right: marginTwips },
            size:
              data.formatting.paperSize === "a4"
                ? { width: 11906, height: 16838 }
                : { width: 12240, height: 15840 },
          },
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return new Uint8Array(buffer);
}

export async function generateLatexProjectZip(
  data: ResumeData,
  templateId: string
): Promise<Uint8Array> {
  const zip = new JSZip();
  const tpl = getTemplateById(templateId);
  const tex = generateLatexFromResume(data, templateId);
  zip.file("main.tex", tex);
  zip.file(
    "README.txt",
    `CareerAlign AI — LaTeX Resume Project\nTemplate: ${tpl.name}\nLicense: ${tpl.licenseName}\nAttribution: ${tpl.attribution}\n\nCompile locally with:\n  tectonic main.tex\n  or\n  pdflatex main.tex\n`
  );
  return zip.generateAsync({ type: "uint8array" });
}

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
      data.education.forEach((e) => lines.push(`${e.institution} — ${e.degree} ${e.fieldOfStudy} (${e.startDate} - ${e.endDate || e.graduationYear})`));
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
  out.push(generatePlainText({ ...data, personalInfo: { fullName: "", headline: "", email: "", phone: "", location: "", linkedin: "", github: "", portfolio: "" } }));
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
