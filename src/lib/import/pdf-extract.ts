export async function extractTextFromPdfBuffer(
  data: Uint8Array | Buffer
): Promise<{ text: string; numpages: number }> {
  const bytes = data instanceof Uint8Array ? new Uint8Array(data) : new Uint8Array(data);
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const doc = await pdfjs.getDocument({
      data: bytes,
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const pageText = tc.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      pages.push(pageText);
    }
    const combined = pages.join("\n").trim();
    if (combined.length >= 20) {
      return {
        text: combined,
        numpages: doc.numPages,
      };
    }
  } catch {
    // Fall back to pdf-parse if pdfjs worker initialization fails in serverless environments
  }

  const pdfParseModule = await import("pdf-parse/lib/pdf-parse.js");
  const pdfParse = pdfParseModule.default ?? pdfParseModule;
  const res = await pdfParse(Buffer.from(bytes));
  return { text: (res.text || "").trim(), numpages: res.numpages || 1 };
}
