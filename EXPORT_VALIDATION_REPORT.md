# Export Validation Report — CareerAlign AI V3

## Verification Summary (PASS)
1. **PDF Exports (`pdf-lib` + `DejaVu`)**:
   - Verified across all 18 templates (`tests/unit/export-audit.test.ts` and `tests/unit/corrective-audit.test.ts`).
   - Preserves Unicode glyphs (`₹`, `€`, accented characters), wraps long unbroken strings without overflowing margins, embeds clickable `/Subtype /Link` URI annotations, and preserves selectable text (`extractTextFromPdfBuffer`).
   - Consistent `>= 95/100` parseability verified across unsaved sample resumes (`tests/unit/ats-and-jd.test.ts`).
2. **Word DOCX Exports (`docx`)**:
   - Verified template-specific alignment, accent colors, font family preferences, and section casing in `word/document.xml` across all 18 templates.
   - Verified Word Editor live `richTextHtml` exports reflect actual TipTap edits rather than stale schema JSON (`generateDocxFromRichTextHtml`), after `sanitizeRichTextHtml`.
3. **LaTeX Source & Offline Tectonic PDF Compilation**:
   - Verified distinct LaTeX `.tex` output across all 18 templates including Jake's Resume MIT license & attribution.
   - Verified live Render compilation (`POST /api/latex/compile`) running `tectonic -X compile ... --untrusted -C` produces `resume_latex.pdf` inside `/latex-studio`.
4. **Application Kit ZIP & Text Formats**:
   - `/api/export` supports PDF, DOCX, TEX, ZIP, TXT, JSON, HTML, and MD; Smart Apply Studio packages `resume.pdf`, `resume.docx`, `resume.tex`, cover letter, outreach, email, interview prep, skill gap report, and `ats-report.json` into a single ZIP via `JSZip`.

## Documented Caveats
- Word (`.docx`), browser `<ResumePreview>`, and LaTeX PDF engines naturally exhibit minor line-wrap/spacing differences due to distinct layout renderers.
