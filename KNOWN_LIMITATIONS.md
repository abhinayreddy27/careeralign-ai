# Known Limitations — CareerAlign AI

1. **External Infrastructure Not Provisioned in Local Audit Environment**: Live Supabase Auth/RLS multi-user tests, live Gemini/OpenAI API calls, and live Docker Tectonic compilation are pending external credentials and a Docker host.
2. **Lossless LaTeX Reverse Sync**: Arbitrary custom LaTeX macros edited in LaTeX Studio cannot be losslessly converted back into Visual Builder JSON; both representations are preserved independently.
3. **PDF Export WinAnsi Encoding (`pdf-lib`)**: Direct `pdf-lib` PDF exports use `StandardFonts.Helvetica` (WinAnsi), so non-Latin-1 glyphs (e.g. `₹`) are replaced by spaces in `pdf-lib` output. Full Unicode is preserved in DOCX, HTML, Markdown, and Tectonic-compiled LaTeX PDFs.
4. **Word vs LaTeX Formatting Parity**: DOCX (`docx`), browser preview, and LaTeX PDF outputs use different layout engines and may exhibit minor spacing/line-wrap differences.
5. **Scanned PDFs (OCR)**: Scanned image-only PDFs without embedded text require an external OCR module; the importer warns when extracted text is sparse.
6. **Remaining `npm audit` Advisories**: `zod <4.6.6` (via `@google/genai`, requires breaking major upgrade to `zod@4`) and dev-only `vitest`/`tinypool` (requires `vitest@5`).
7. **Accessibility**: Automated axe-core and manual screen-reader verification across all pages is pending; WCAG 2.2 AA compliance is a target, not a certified claim.
