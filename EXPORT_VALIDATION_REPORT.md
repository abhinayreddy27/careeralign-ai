# Export Validation Report — CareerAlign AI

## Verified Exports (Automated Audit in `tests/unit/export-audit.test.ts`)
1. **PDF Export (`generatePdfBytes` via `pdf-lib`)**:
   - Tested across **all 18 templates** (`traditional-ats` through `biodata-format`).
   - Verified `useObjectStreams: false` (PDF 1.4 compatibility) after catching a real `pdf-parse` stream error during audit.
   - Verified extracted text via `extractTextFromPdfBuffer` (`pdfjs-dist` v4) preserves candidate name (`Aarav Sharma`), company (`CloudScale Systems`), and skills (`TypeScript`).
   - Tested A4 and US Letter page sizes and multi-page overflow.
2. **DOCX Export (`generateDocxBytes` via `docx`)**:
   - Verified valid `PK` zip header and extracted text via `mammoth.extractRawText` preserving name, company, education (`University of California, Berkeley`), and projects (`OpenTrace Profiler`).
3. **LaTeX `.tex` & `.zip` Export (`generateLatexFromResume`, `generateLatexProjectZip`)**:
   - Verified valid `\documentclass` source, escaped special characters, and `README.txt` attribution/license inclusion inside ZIP.
4. **TXT, JSON, HTML, Markdown Exports**:
   - Verified valid output structure for all 4 formats.

## Known Export Formatting Limitations
- **PDF Unicode / Symbols**: `pdf-lib` uses `StandardFonts.Helvetica` (WinAnsi encoding), so non-Latin-1 symbols (e.g. `₹`) are replaced by spaces in `pdf-lib` PDFs; full Unicode is preserved in DOCX, HTML, Markdown, and LaTeX `.tex` (compiled with Tectonic/XeLaTeX).
- **PDF Hyperlinks**: `pdf-lib` renders URLs as selectable text; clickable URI annotations are supported in HTML/Print and LaTeX (`\href`).
- **Word vs LaTeX Parity**: DOCX and LaTeX use different layout engines and may exhibit minor spacing/line-wrap differences.
