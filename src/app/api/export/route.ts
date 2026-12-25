import { NextResponse } from "next/server";
import { z } from "zod";
import { ResumeDataSchema } from "@/lib/schema/resume";
import {
  generateDocxBytes,
  generateHtmlDocument,
  generateLatexProjectZip,
  generateMarkdown,
  generatePdfBytes,
  generatePlainText,
} from "@/lib/export/exporters";
import { generateLatexFromResume } from "@/lib/latex/generator";
import { generateDocxFromRichTextHtml } from "@/lib/export/rich-text-docx";
import { getAuthContext } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/ai/gemini";
import { sanitizeRichTextHtml } from "@/lib/security/html-sanitize";
import { slugifyFilename } from "@/lib/utils";

const exportRequestSchema = z.object({
  format: z.enum(["pdf", "docx", "tex", "zip", "txt", "json", "html", "md"]),
  templateId: z.string().default("traditional-ats"),
  filename: z.string().default("resume"),
  data: ResumeDataSchema,
  richTextHtml: z.string().optional(),
});

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`export:${auth.ctx.userId}`, 40, 60_000)) {
    return NextResponse.json({ error: "Export rate limit exceeded." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = exportRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid export payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { format, templateId, filename, data, richTextHtml } = parsed.data;
    const safeName = slugifyFilename(filename);

    if (format === "pdf") {
      const bytes = await generatePdfBytes(data, templateId);
      return new NextResponse(Buffer.from(bytes), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
        },
      });
    }

    if (format === "docx") {
      const safeHtml = richTextHtml ? sanitizeRichTextHtml(richTextHtml) : "";
      const bytes = safeHtml
        ? await generateDocxFromRichTextHtml(safeHtml, data.formatting.paperSize)
        : await generateDocxBytes(data, templateId);
      return new NextResponse(Buffer.from(bytes), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${safeName}.docx"`,
        },
      });
    }

    if (format === "zip") {
      const bytes = await generateLatexProjectZip(data, templateId);
      return new NextResponse(Buffer.from(bytes), {
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="${safeName}_latex.zip"`,
        },
      });
    }

    if (format === "tex") {
      const tex = generateLatexFromResume(data, templateId);
      return new NextResponse(tex, {
        headers: {
          "Content-Type": "application/x-tex; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.tex"`,
        },
      });
    }

    if (format === "txt") {
      return new NextResponse(generatePlainText(data), {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.txt"`,
        },
      });
    }

    if (format === "md") {
      return new NextResponse(generateMarkdown(data), {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.md"`,
        },
      });
    }

    if (format === "html") {
      return new NextResponse(generateHtmlDocument(data), {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.html"`,
        },
      });
    }

    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeName}.json"`,
      },
    });
  } catch (err) {
    console.error("Export error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Failed to generate export document." },
      { status: 500 }
    );
  }
}
