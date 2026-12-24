# Test Report — CareerAlign AI

## Executed Checks (Observed)
1. **TypeScript Typecheck** (`npm.cmd run typecheck`): **PASSED** (0 errors).
2. **Unit & Integration Tests** (`npm.cmd test` — Vitest v3.2.7): **PASSED** (3 test files, 13/13 tests passed):
   - `tests/unit/resume-schema.test.ts` (4/4): Schema validation, fresher completeness scoring, fresher defaults, 16+ templates & MIT attribution.
   - `tests/unit/ats-and-jd.test.ts` (3/3): JD skill extraction, prompt-injection sanitization, transparent 100-point ATS scoring, general quality score separation.
   - `tests/unit/import-export-security.test.ts` (6/6): Real PDF (`%PDF-`) generation, real DOCX (`PK`) generation, LaTeX & ZIP generation, TXT/MD/HTML exports, plain-text import parsing, LaTeX `\write18` & path-traversal security blocking.
3. **Production Build** (`npm.cmd run build` — Next.js 16.5.3 webpack): **PASSED** (36/36 routes compiled & generated).
4. **Live Server Route & Health Probe** (`npm.cmd run start -- -p 3105`): **PASSED** (`/`, `/dashboard`, `/builder`, `/word-editor`, `/latex-studio`, `/templates`, `/ats-checker`, `/jd-analyzer`, `/job-tracker`, `/api/health` all returned HTTP `200`).

## Pending External Verification
- **Playwright E2E Suite** (`tests/e2e/smoke.spec.ts`): Written, not executed in this sandboxed environment without browser binary verification.
- **Supabase Live DB/RLS**: Schema & RLS policies written in `supabase/migrations/001_initial_schema.sql`; live execution pending user's Supabase project credentials in `.env.local`.
- **Gemini AI Live Calls**: Server endpoints implemented; live API calls pending `GEMINI_API_KEY` in `.env.local`.
- **Docker Tectonic LaTeX Compilation**: Container service & `docker-compose.yml` implemented; live container test pending Docker installation on host.
