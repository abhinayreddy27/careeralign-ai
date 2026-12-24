import { NextResponse } from "next/server";
import mammoth from "mammoth";
import JSZip from "jszip";
import { ResumeDataSchema } from "@/lib/schema/resume";
import {
  parsePlainTextToResume,
  stripHtmlTags,
  stripLatexCommands,
} from "@/lib/import/parser";
import { extractTextFromPdfBuffer } from "@/lib/import/pdf-extract";
import { getAuthContext } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/ai/gemini";

const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB (fits Vercel Hobby 4.5 MB limit)
const MAX_ZIP_ENTRIES = 60;
const MAX_ZIP_UNCOMPRESSED_BYTES = 15 * 1024 * 1024; // 15MB ZIP-bomb guard

function isSafeZipPath(filePath: string): boolean {
  if (!filePath || filePath.startsWith("/") || filePath.startsWith("\\")) return false;
  if (filePath.includes("..") || filePath.includes("\0")) return false;
  return true;
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`import:${auth.ctx.userId}`, 20, 60_000)) {
    return NextResponse.json({ error: "Import rate limit exceeded." }, { status: 429 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 4 MB upload limit (Vercel Hobby request limit)." },
        { status: 413 }
      );
    }

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const buffer = Buffer.from(await file.arrayBuffer());

    if (ext === "json") {
      const parsedJson = JSON.parse(buffer.toString("utf-8"));
      const validated = ResumeDataSchema.safeParse(parsedJson);
      if (!validated.success) {
        return NextResponse.json(
          { error: "Invalid JSON resume schema.", details: validated.error.flatten() },
          { status: 400 }
        );
      }
      return NextResponse.json({
        fileName: file.name,
        fileType: "json",
        resume: validated.data,
        extractedText: JSON.stringify(validated.data, null, 2),
        uncertainFields: [],
        warnings: [],
        detectedSections: validated.data.sectionOrder,
      });
    }

    if (ext === "docx") {
      const result = await mammoth.extractRawText({ buffer });
      const parsed = parsePlainTextToResume(result.value);
      return NextResponse.json({
        fileName: file.name,
        fileType: "docx",
        ...parsed,
        warnings: [
          ...parsed.warnings,
          ...result.messages.map((m) => m.message),
        ],
      });
    }

    if (ext === "pdf") {
      const pdfData = await extractTextFromPdfBuffer(buffer);
      const parsed = parsePlainTextToResume(pdfData.text || "");
      if (!pdfData.text || pdfData.text.trim().length < 20) {
        parsed.warnings.push(
          "Very little selectable text was extracted. If this is a scanned PDF, enable OCR or verify all fields manually."
        );
      }
      return NextResponse.json({
        fileName: file.name,
        fileType: "pdf",
        pageCount: pdfData.numpages,
        ...parsed,
      });
    }

    if (ext === "tex") {
      const texSource = buffer.toString("utf-8");
      const plain = stripLatexCommands(texSource);
      const parsed = parsePlainTextToResume(plain);
      parsed.warnings.push(
        "Custom LaTeX macros may not map 1:1 into structured fields. Review all sections carefully."
      );
      return NextResponse.json({
        fileName: file.name,
        fileType: "tex",
        rawSource: texSource,
        ...parsed,
      });
    }

    if (ext === "zip") {
      const zip = await JSZip.loadAsync(buffer);
      const entries = Object.values(zip.files);
      if (entries.length > MAX_ZIP_ENTRIES) {
        return NextResponse.json(
          { error: "ZIP archive contains too many entries." },
          { status: 400 }
        );
      }

      let totalBytes = 0;
      const latexFiles: Array<{ path: string; content: string }> = [];

      for (const entry of entries) {
        if (!isSafeZipPath(entry.name)) {
          return NextResponse.json(
            { error: `Unsafe path detected in ZIP archive: ${entry.name}` },
            { status: 400 }
          );
        }
        if (entry.dir) continue;
        const allowedExt = /\.(tex|bib|cls|sty|txt|md)$/i.test(entry.name);
        if (!allowedExt) continue;

        const content = await entry.async("string");
        totalBytes += Buffer.byteLength(content, "utf-8");
        if (totalBytes > MAX_ZIP_UNCOMPRESSED_BYTES) {
          return NextResponse.json(
            { error: "ZIP archive exceeds uncompressed size limit (ZIP bomb protection)." },
            { status: 400 }
          );
        }
        latexFiles.push({ path: entry.name, content });
      }

      const mainTex =
        latexFiles.find((f) => f.path.endsWith("main.tex")) ??
        latexFiles.find((f) => f.path.endsWith(".tex"));

      if (!mainTex) {
        return NextResponse.json(
          { error: "No .tex file found in the uploaded ZIP archive." },
          { status: 400 }
        );
      }

      const parsed = parsePlainTextToResume(stripLatexCommands(mainTex.content));
      return NextResponse.json({
        fileName: file.name,
        fileType: "zip",
        latexFiles,
        ...parsed,
      });
    }

    if (ext === "html" || ext === "htm") {
      const plain = stripHtmlTags(buffer.toString("utf-8"));
      return NextResponse.json({
        fileName: file.name,
        fileType: "html",
        ...parsePlainTextToResume(plain),
      });
    }

    if (ext === "txt" || ext === "md") {
      return NextResponse.json({
        fileName: file.name,
        fileType: ext,
        ...parsePlainTextToResume(buffer.toString("utf-8")),
      });
    }

    return NextResponse.json(
      { error: `Unsupported file type: .${ext}` },
      { status: 400 }
    );
  } catch (err) {
    console.error("Import error:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { error: "Failed to parse uploaded resume document." },
      { status: 500 }
    );
  }
}
