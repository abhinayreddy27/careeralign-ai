import {
  AlignmentType,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";

type Alignment = (typeof AlignmentType)[keyof typeof AlignmentType];

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseInlineRuns(
  htmlFragment: string,
  baseSizeHalfPt = 20
): Array<TextRun | ExternalHyperlink> {
  const runs: Array<TextRun | ExternalHyperlink> = [];
  const tokenRegex = /(<\/?(?:strong|b|em|i|u|a)(?:\s+[^>]*)?>)/gi;
  const parts = htmlFragment.split(tokenRegex).filter(Boolean);

  let bold = false;
  let italics = false;
  let underline = false;
  let activeHref: string | null = null;

  for (const part of parts) {
    if (part.startsWith("<")) {
      const lower = part.toLowerCase();
      if (lower.startsWith("<strong") || lower.startsWith("<b")) bold = true;
      else if (lower === "</strong>" || lower === "</b>") bold = false;
      else if (lower.startsWith("<em") || lower.startsWith("<i")) italics = true;
      else if (lower === "</em>" || lower === "</i>") italics = false;
      else if (lower.startsWith("<u")) underline = true;
      else if (lower === "</u>") underline = false;
      else if (lower.startsWith("<a")) {
        const hrefMatch = part.match(/href\s*=\s*["']([^"']+)["']/i);
        activeHref = hrefMatch ? hrefMatch[1] : null;
      } else if (lower === "</a>") {
        activeHref = null;
      }
      continue;
    }

    const clean = decodeEntities(part.replace(/<[^>]+>/g, ""));
    if (!clean) continue;

    if (activeHref && (activeHref.startsWith("http") || activeHref.startsWith("mailto:"))) {
      runs.push(
        new ExternalHyperlink({
          link: activeHref,
          children: [
            new TextRun({
              text: clean,
              bold,
              italics,
              style: "Hyperlink",
              size: baseSizeHalfPt,
            }),
          ],
        })
      );
    } else {
      runs.push(
        new TextRun({
          text: clean,
          bold,
          italics,
          underline: underline ? {} : undefined,
          size: baseSizeHalfPt,
        })
      );
    }
  }

  return runs.length > 0 ? runs : [new TextRun({ text: "", size: baseSizeHalfPt })];
}

function extractAlignment(attrs: string): Alignment | undefined {
  if (/text-align\s*:\s*center/i.test(attrs)) return AlignmentType.CENTER;
  if (/text-align\s*:\s*right/i.test(attrs)) return AlignmentType.RIGHT;
  if (/text-align\s*:\s*justify/i.test(attrs)) return AlignmentType.JUSTIFIED;
  return undefined;
}

export async function generateDocxFromRichTextHtml(
  html: string,
  paperSize: "a4" | "letter" = "letter"
): Promise<Uint8Array> {
  const children: Paragraph[] = [];
  const blockRegex = /<(h1|h2|h3|p|li)([^>]*)>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(html)) !== null) {
    const tag = match[1].toLowerCase();
    const attrs = match[2] || "";
    const inner = match[3] || "";
    const alignment = extractAlignment(attrs);

    if (tag === "h1") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment,
          spacing: { before: 120, after: 80 },
          children: parseInlineRuns(inner, 30),
        })
      );
    } else if (tag === "h2") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          alignment,
          spacing: { before: 160, after: 60 },
          children: parseInlineRuns(inner, 24),
        })
      );
    } else if (tag === "h3") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          alignment,
          spacing: { before: 120, after: 40 },
          children: parseInlineRuns(inner, 22),
        })
      );
    } else if (tag === "li") {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          alignment,
          children: parseInlineRuns(inner, 20),
        })
      );
    } else {
      children.push(
        new Paragraph({
          alignment,
          spacing: { after: 60 },
          children: parseInlineRuns(inner, 20),
        })
      );
    }
  }

  if (children.length === 0) {
    const plain = decodeEntities(html.replace(/<[^>]+>/g, " ").trim());
    children.push(new Paragraph({ children: [new TextRun({ text: plain || " " })] }));
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size:
              paperSize === "a4"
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
