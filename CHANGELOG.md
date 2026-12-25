# Changelog — CareerAlign AI

## V3 Remediation & Smart Apply Release (`f95f0ed` + Docs)
### Fixed
- Resolved live `ats_analyses_resume_id_fkey` and dependent FK failures by ensuring parent `resumes` rows persist to Supabase before child inserts (`ensureResumePersistedToCloud` in `src/lib/store/supabase-sync.ts`).
- Fixed PDF document parseability false-positive (`tableRiskDetected` firing `-10` on single-line `|` contact separators) and `pdf-extract` fallback (`pdf-parse`) when `pdfjs` returns empty text.
- Eliminated duplicate cloud-sync error toasts and account-switching race conditions in `WorkspaceProvider`.
- Applied missing Supabase migrations (`001_initial_schema.sql`, `002_rbac_and_soft_delete.sql`), seeded `18` templates, granted PostgREST privileges (`003_grants.sql`), and consolidated `supabase/apply_all_safe.sql`.
- Synced `LATEX_COMPILER_API_KEY` across Vercel & Render, added missing Tectonic shared libraries, and pre-warmed font metrics (`lasy5`–`lasy10`, `helvet`, `lmroman*`) inside `services/latex-compiler/Dockerfile` with offline `-C` enforcement.
- Fixed bracketed IPv6 SSRF detection (`http://[::1]/`) in `src/lib/security/sanitize.ts`.
- Updated default `GEMINI_MODEL` to `gemini-3.5-flash-lite` in `src/lib/env.ts`.

### Added
- **Smart Apply Studio (`/smart-apply`)**: End-to-end 1-click workflow from resume/master profile + JD paste/SSRF-safe URL import (`/api/jd/fetch-url`) to truthful tailoring diff, before/after ATS scores, complete Application Kit ZIP export, and Job Tracker saving.
- Live **Cloud Sync & Connectivity Badge** (`Saving...`, `Saved to cloud`, `Saved locally`, `Sync pending`, `Sync failed`, `Offline`) in `AppShell`.
- **Master Profile Extensions**: All 18 sections + `factSources` origin tracking.
- **Word Editor**: Find & Replace, Page Break button, and `sanitizeRichTextHtml` XSS filtering.
- **Portfolio Builder**: Theme selector (`Minimal Navy`, `Slate Editorial`, `Dark Developer`), Print view, and explicit privacy notice.
- **PWA Manifest**: `/manifest.webmanifest` (`src/app/manifest.ts`).
- **ATS Checker**: Severity-ranked actionable fixes, bullet quality diagnostics, and downloadable JSON/Markdown ATS reports.
