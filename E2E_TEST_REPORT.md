# E2E Test Report — CareerAlign AI V3

## Automated Browser & Unit Results Observed
- **ESLint (`npm.cmd run lint`)**: **PASS** (`0` errors, `0` warnings)
- **TypeScript (`npm.cmd run typecheck`)**: **PASS** (`0` errors)
- **Vitest (`npm.cmd test`)**: **PASS** (`7/7` test files, `31/31` tests)
  - `tests/unit/resume-schema.test.ts` (`4` tests)
  - `tests/unit/ats-and-jd.test.ts` (`4` tests, including reproducible `>=95` PDF+DOCX parseability across unsaved samples)
  - `tests/unit/advanced-features.test.ts` (`4` tests)
  - `tests/unit/import-export-security.test.ts` (`6` tests)
  - `tests/unit/corrective-audit.test.ts` (`6` tests)
  - `tests/unit/export-audit.test.ts` (`3` tests)
  - `tests/unit/security-and-v3.test.ts` (`4` tests — XSS sanitization, IPv4/IPv6 SSRF guard, recruiter outreach/cover letter grounding, MasterProfileSchema)
- **Playwright (`npx.cmd playwright test --retries=0`)**: **PASS** (`8/8` tests across `chromium` desktop and `mobile-chrome`, `41.9s`)
  - Covers builder persistence, version snapshot & restore, JD analyzer injection detection, ATS checker parseability, job tracker Kanban/table, master profile, CGPA calculator, settings data export, 404 page, homepage responsive navigation & overflow (`360px`–`1920px`), template modal, staging pricing, privacy/terms, SEO endpoints, `/smart-apply`, `/word-editor` Find & Replace, `/portfolio` themes, and `/manifest.webmanifest`.

## Production Live Verification Matrix (`https://careeralign-ai-ten.vercel.app/`)
- **PASS**: Auth & `/dashboard` session resolution, Supabase `public.resumes` CRUD + clean-cache hydration, Word Editor save, LaTeX Studio project save & live offline Tectonic compilation (`resume_latex.pdf`), ATS Checker, `/api/export` PDF/DOCX, Gemini `gemini-3.5-flash-lite` `/api/ai/optimize`, and `DELETE /api/account/delete`.
- **NOT TESTED**: Automated multi-engine WebKit/Firefox cross-browser matrix; automated live two-account browser-switch stress test on production; live URL import against external job boards in browser E2E.
